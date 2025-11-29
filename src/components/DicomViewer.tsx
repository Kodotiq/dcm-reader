import React, { useEffect, useRef, useState } from "react";
import * as cornerstone from "cornerstone-core";
import * as cornerstoneWADOImageLoader from "cornerstone-wado-image-loader";
import * as dicomParser from "dicom-parser";
import { ZoomIn, ZoomOut, Maximize2 } from "lucide-react";

// Types
export interface Annotation {
  id: string;
  x: number;
  y: number;
  imageX: number;
  imageY: number;
  text: string;
}

interface DicomViewerProps {
  file?: File | null;
  files?: File[];
  currentIndex?: number;
  onIndexChange?: (newIndex: number) => void;
  onAnnotationsChange: (annotations: Annotation[]) => void;
  annotations: Annotation[];
}

export const DicomViewer: React.FC<DicomViewerProps> = ({ file = null, files, currentIndex, onIndexChange, onAnnotationsChange, annotations }) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [imageData, setImageData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showAnnotationInput, setShowAnnotationInput] = useState(false);
  const [newAnnotation, setNewAnnotation] = useState<Partial<Annotation> | null>(null);
  const [annotationText, setAnnotationText] = useState("");
  const [isInitialized, setIsInitialized] = useState(false);
  const lastWheelTimeRef = useRef<number>(0);
  const draggingRef = useRef<string | null>(null);
  const dragOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Initialize Cornerstone
  useEffect(() => {
    const initCornerstone = async () => {
      try {
        // Configure cornerstone WADO Image Loader
        (cornerstoneWADOImageLoader as any).external.cornerstone = cornerstone;
        (cornerstoneWADOImageLoader as any).external.dicomParser = dicomParser;

        // Configure for web workers
        (cornerstoneWADOImageLoader as any).configure({
          useWebWorkers: false, // Disable for simplicity
          decodeConfig: {
            convertYBRtoRGB: true,
            convertPALETTECOLORtoRGB: true,
            convertToSigned: true,
          },
        });

        setIsInitialized(true);
      } catch (err) {
        console.error("Failed to initialize Cornerstone:", err);
        setError("Failed to initialize DICOM viewer");
      }
    };

    initCornerstone();
  }, []);

  // Load DICOM file
  // Choose active file (support either single `file` prop or `files` + `currentIndex`)
  const activeFile = files && typeof currentIndex === "number" ? files[currentIndex] : file;

  useEffect(() => {
    if (!activeFile || !isInitialized || !viewportRef.current) return;

    const loadDicomFile = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const element = viewportRef.current!;

        // Check if this is a DICOM file
        if (!activeFile.name.toLowerCase().includes(".dcm") && activeFile.type !== "application/dicom") {
          // Try to load as regular image first
          const objectUrl = URL.createObjectURL(file);
          const img = new Image();

          img.onload = () => {
            try {
              // Enable cornerstone for this element
              cornerstone.enable(element);

              // Create a simple image object for cornerstone
              const image = {
                imageId: "custom:" + objectUrl,
                minPixelValue: 0,
                maxPixelValue: 255,
                slope: 1.0,
                intercept: 0,
                windowCenter: 128,
                windowWidth: 256,
                rows: img.height,
                columns: img.width,
                height: img.height,
                width: img.width,
                color: false,
                columnPixelSpacing: 1.0,
                rowPixelSpacing: 1.0,
                invert: false,
                sizeInBytes: img.width * img.height,
                getPixelData: () => new Uint8Array(img.width * img.height),
                getCanvas: () => {
                  const canvas = document.createElement("canvas");
                  canvas.width = img.width;
                  canvas.height = img.height;
                  const ctx = canvas.getContext("2d");
                  ctx?.drawImage(img, 0, 0);
                  return canvas;
                },
                getImage: () => img,
              };

              cornerstone.displayImage(element, image);
              setImageData(image);
              setIsLoading(false);
            } catch (err) {
              console.error("Error displaying image:", err);
              setError("Failed to display image");
              setIsLoading(false);
            }
          };

          img.onerror = () => {
            setError("This file could not be loaded. Please ensure it is a valid DICOM or image file.");
            setIsLoading(false);
            URL.revokeObjectURL(objectUrl);
          };

          img.src = objectUrl;
          return;
        }

        // Handle DICOM files
        const arrayBuffer = await activeFile.arrayBuffer();
        const byteArray = new Uint8Array(arrayBuffer);

        // Parse DICOM to extract metadata
        try {
          const dataSet = dicomParser.parseDicom(byteArray);
          const patientName = dataSet.string("x00100010") || "Unknown";
          const studyDate = dataSet.string("x00080020") || "Unknown";
          const modality = dataSet.string("x00080060") || "Unknown";
          const studyDescription = dataSet.string("x00081030") || "No description";

          console.log("DICOM Metadata:", {
            patientName,
            studyDate,
            modality,
            studyDescription,
            rows: dataSet.uint16("x00280010"),
            columns: dataSet.uint16("x00280011"),
          });
        } catch (parseErr) {
          console.warn("Could not parse DICOM metadata:", parseErr);
        }

        // Create a blob URL for the DICOM file
        const blob = new Blob([byteArray], { type: "application/dicom" });
        const url = URL.createObjectURL(blob);
        const imageId = `wadouri:${url}`;

        // Enable cornerstone for this element
        cornerstone.enable(element);

        // Load and display the DICOM image
        const image = await cornerstone.loadImage(imageId);
        await cornerstone.displayImage(element, image);

        setImageData(image);
        setIsLoading(false);
      } catch (err) {
        console.error("Failed to load DICOM file:", err);
        setError("Failed to load file. Please ensure it is a valid DICOM file.");
        setIsLoading(false);
      }
    };

    loadDicomFile();

    // Cleanup
    return () => {
      if (viewportRef.current) {
        try {
          cornerstone.disable(viewportRef.current);
        } catch (err) {
          console.warn("Failed to disable viewport:", err);
        }
      }
    };
  }, [file, isInitialized]);

  // Handle viewport click for annotations
  const handleViewportClick = (event: React.MouseEvent) => {
    if (!imageData || isLoading || !viewportRef.current) return;

    const rect = viewportRef.current.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    const newAnnotationData: Partial<Annotation> = {
      id: `annotation-${Date.now()}`,
      x,
      y,
      imageX: x, // For demo purposes, using canvas coordinates
      imageY: y,
      text: "",
    };

    setNewAnnotation(newAnnotationData);
    setShowAnnotationInput(true);
  };

  // helper: detect circular area bounds (approx) inside viewport by sampling pixel alpha
  const detectCircularBounds = (): { leftRadiusX: number; rightRadiusX: number } | null => {
    const elem = viewportRef.current;
    if (!elem) return null;
    // Use element size and assume image is centered with black margins left/right.
    const w = elem.offsetWidth;
    // If image is roughly square in the middle, compute left/right margins as 12% of width if black present
    const leftMargin = Math.max(40, Math.round(w * 0.12));
    const rightMargin = Math.max(40, Math.round(w * 0.12));
    return { leftRadiusX: leftMargin, rightRadiusX: rightMargin };
  };

  // Save annotation
  const saveAnnotation = () => {
    if (newAnnotation && annotationText.trim()) {
      const annotation: Annotation = {
        ...newAnnotation,
        text: annotationText.trim(),
      } as Annotation;

      onAnnotationsChange([...annotations, annotation]);
    }
    setShowAnnotationInput(false);
    setNewAnnotation(null);
    setAnnotationText("");
  };

  // Zoom functions using Cornerstone viewport
  const zoomIn = () => {
    if (viewportRef.current && imageData) {
      try {
        const viewport = cornerstone.getViewport(viewportRef.current);
        viewport.scale *= 1.2;
        cornerstone.setViewport(viewportRef.current, viewport);
      } catch (err) {
        console.error("Failed to zoom in:", err);
      }
    }
  };

  const zoomOut = () => {
    if (viewportRef.current && imageData) {
      try {
        const viewport = cornerstone.getViewport(viewportRef.current);
        viewport.scale = Math.max(viewport.scale * 0.8, 0.1);
        cornerstone.setViewport(viewportRef.current, viewport);
      } catch (err) {
        console.error("Failed to zoom out:", err);
      }
    }
  };

  const resetView = () => {
    if (viewportRef.current && imageData) {
      try {
        cornerstone.reset(viewportRef.current);
      } catch (err) {
        console.error("Failed to reset view:", err);
      }
    }
  };

  // Wheel handler to scroll through slices (files)
  const handleWheel = (e: React.WheelEvent) => {
    if (!files || !onIndexChange || typeof currentIndex !== "number") return;
    const now = Date.now();
    // simple debounce to avoid rapid jumps
    if (now - lastWheelTimeRef.current < 150) {
      return;
    }
    lastWheelTimeRef.current = now;
    const delta = Math.sign(e.deltaY);
    if (delta === 0) return;
    const newIndex = delta > 0 ? Math.min(files.length - 1, currentIndex + 1) : Math.max(0, currentIndex - 1);
    if (newIndex !== currentIndex) {
      onIndexChange(newIndex);
    }
    e.preventDefault();
  };

  // Drag handlers for moving annotation labels
  const startAnnotationDrag = (annotation: Annotation, clientX: number, clientY: number) => {
    const rect = viewportRef.current!.getBoundingClientRect();
    draggingRef.current = annotation.id;
    dragOffsetRef.current = { x: clientX - rect.left - annotation.x, y: clientY - rect.top - annotation.y };

    const onMove = (ev: MouseEvent) => {
      if (!draggingRef.current) return;
      const r = viewportRef.current!.getBoundingClientRect();
      const newX = Math.max(0, Math.min(r.width, ev.clientX - r.left - dragOffsetRef.current.x));
      const newY = Math.max(0, Math.min(r.height, ev.clientY - r.top - dragOffsetRef.current.y));
      onAnnotationsChange(annotations.map((a) => (a.id === draggingRef.current ? { ...a, x: newX, y: newY } : a)));
    };

    const onUp = () => {
      draggingRef.current = null;
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  if (error) {
    return (
      <div className="card p-8 text-center">
        <div className="text-red-400 text-lg font-semibold mb-2">Error</div>
        <div className="text-slate-400">{error}</div>
        <div className="text-slate-500 mt-4 text-sm">For a full DICOM viewer experience, consider using professional tools like OHIF Viewer.</div>
      </div>
    );
  }

  if (!file) {
    return (
      <div className="card p-8 text-center">
        <div className="text-slate-400 text-lg mb-2">No file loaded</div>
        <div className="text-slate-500">Upload a DICOM (.dcm) or image file to begin viewing</div>
        <div className="text-slate-600 mt-2 text-sm">This viewer supports both DICOM medical images and regular image formats.</div>
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center justify-between p-4 border-b border-slate-700">
        <div className="flex items-center gap-2">
          <button
            onClick={zoomIn}
            className="btn-secondary p-2"
            title="Zoom In"
            disabled={isLoading}
          >
            <ZoomIn className="w-5 h-5" />
          </button>
          <button
            onClick={zoomOut}
            className="btn-secondary p-2"
            title="Zoom Out"
            disabled={isLoading}
          >
            <ZoomOut className="w-5 h-5" />
          </button>
          <button
            onClick={resetView}
            className="btn-secondary p-2"
            title="Reset View"
            disabled={isLoading}
          >
            <Maximize2 className="w-5 h-5" />
          </button>
          <div className="text-xs text-slate-500 ml-2">Click on image to add annotations</div>
        </div>

        <div className="text-sm text-slate-400">{isLoading ? "Loading..." : `${annotations.length} annotations`}</div>
      </div>

      {/* Viewport */}
      <div className="relative bg-black">
        <div
          ref={viewportRef}
          className="w-full h-96 cursor-crosshair"
          onClick={handleViewportClick}
          onWheel={handleWheel}
          style={{ minHeight: "384px" }}
        />

        {/* Annotations Overlay */}
        {annotations.map((annotation) => {
          // Place annotation text inside the image, to the right or left of the point
          const textBoxWidth = 160;
          const textBoxHeight = 32;
          const margin = 12;
          const pointRadius = 7;
          // Detect circular area margins and place text within left/right black margins
          const bounds = detectCircularBounds();
          const isRightSide = bounds ? annotation.x > viewportRef.current!.offsetWidth / 2 : annotation.x > viewportRef.current!.offsetWidth / 2;
          let textLeft = annotation.x + pointRadius + margin;
          // If point is on right side, place text to the left inside the right black margin
          if (isRightSide && bounds) {
            // Place text inside the right black margin area
            textLeft = viewportRef.current!.offsetWidth - bounds.rightRadiusX + margin - textBoxWidth;
          } else if (!isRightSide && bounds) {
            // Place text inside the left black margin
            textLeft = bounds.leftRadiusX - margin;
          }
          const textTop = Math.max(8, Math.min(viewportRef.current!.offsetHeight - textBoxHeight - 8, annotation.y - textBoxHeight / 2));
          return (
            <React.Fragment key={annotation.id}>
              {/* Draw the point */}
              <div
                className="absolute z-10 pointer-events-none"
                style={{
                  left: annotation.x - pointRadius,
                  top: annotation.y - pointRadius,
                  width: pointRadius * 2,
                  height: pointRadius * 2,
                }}
              >
                <div
                  style={{
                    width: pointRadius * 2,
                    height: pointRadius * 2,
                    borderRadius: "50%",
                    background: "#ef4444",
                    border: "2px solid #fff",
                    boxShadow: "0 0 6px #ef4444",
                  }}
                />
              </div>
              {/* Draw the line from point to text */}
              {annotation.text && (
                <svg
                  className="absolute z-10 pointer-events-none"
                  style={{
                    left: 0,
                    top: 0,
                    width: "100%",
                    height: "100%",
                    overflow: "visible",
                  }}
                >
                  <line
                    x1={annotation.x}
                    y1={annotation.y}
                    x2={isRightSide ? textLeft + textBoxWidth : textLeft}
                    y2={annotation.y}
                    stroke="#ef4444"
                    strokeWidth={2}
                  />
                </svg>
              )}
              {/* Draw the text box inside the image */}
              {annotation.text && (
                <div
                  className="absolute z-20 pointer-events-auto"
                  onMouseDown={(e) => {
                    // start drag
                    e.stopPropagation();
                    startAnnotationDrag(annotation, e.clientX, e.clientY);
                  }}
                  style={{
                    left: textLeft,
                    top: textTop,
                    minWidth: textBoxWidth,
                    maxWidth: 240,
                    background: "rgba(30,41,59,0.95)",
                    color: "#fff",
                    fontSize: 14,
                    padding: "6px 12px",
                    borderRadius: 8,
                    boxShadow: "0 2px 8px rgba(0,0,0,0.25)",
                    whiteSpace: "nowrap",
                    cursor: draggingRef.current === annotation.id ? "grabbing" : "grab",
                  }}
                >
                  {annotation.text}
                </div>
              )}
            </React.Fragment>
          );
        })}

        {/* Loading overlay */}
        {isLoading && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <div className="text-white text-lg">Loading image...</div>
          </div>
        )}

        {/* Instructions overlay when no image is loaded */}
        {!isLoading && !imageData && (
          <div className="absolute inset-0 flex items-center justify-center text-slate-500">
            <div className="text-center">
              <div className="text-lg mb-2">Upload an image to begin</div>
              <div className="text-sm">Click on the image to add annotations</div>
            </div>
          </div>
        )}
      </div>

      {/* Annotation Input Modal */}
      {showAnnotationInput && newAnnotation && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-slate-800 rounded-lg p-6 w-80">
            <h3 className="text-lg font-semibold text-white mb-4">Add Annotation</h3>
            <input
              type="text"
              value={annotationText}
              onChange={(e) => setAnnotationText(e.target.value)}
              placeholder="Enter annotation text..."
              className="w-full p-3 bg-slate-700 text-white rounded border border-slate-600 focus:border-blue-500 focus:outline-none"
              autoFocus
              onKeyPress={(e) => e.key === "Enter" && saveAnnotation()}
            />
            <div className="flex gap-3 mt-4">
              <button
                onClick={saveAnnotation}
                className="btn-primary flex-1"
                disabled={!annotationText.trim()}
              >
                Save
              </button>
              <button
                onClick={() => {
                  setShowAnnotationInput(false);
                  setNewAnnotation(null);
                  setAnnotationText("");
                }}
                className="btn-secondary flex-1"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
