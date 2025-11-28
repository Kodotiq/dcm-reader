import { useState } from 'react';
import { FileUploader } from './components/FileUploader';
import { DicomViewer, type Annotation } from './components/DicomViewer';
import { AnnotationList } from './components/AnnotationList';
import './App.css';

function App() {
  const [files, setFiles] = useState<File[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [annotationsMap, setAnnotationsMap] = useState<Record<string, Annotation[]>>({});

  const handleFilesSelect = (selectedFiles: File[]) => {
    setFiles(selectedFiles);
    setSelectedIndex(0);
    // Initialize annotations array per file
    const newMap: Record<string, Annotation[]> = {};
    selectedFiles.forEach((f) => {
      newMap[f.name] = [];
    });
    setAnnotationsMap(newMap);
  };

  const handleAnnotationsChange = (newAnnotations: Annotation[]) => {
    const current = files[selectedIndex];
    if (!current) return;
    setAnnotationsMap((prev) => ({ ...prev, [current.name]: newAnnotations }));
  };

  const handleDeleteAnnotation = (id: string) => {
    const current = files[selectedIndex];
    if (!current) return;
    setAnnotationsMap((prev) => ({
      ...prev,
      [current.name]: prev[current.name].filter((a) => a.id !== id),
    }));
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-white">
                MAIOS DICOM Viewer
              </h1>
              <p className="text-slate-400 mt-1">
                Advanced medical imaging with annotation tools
              </p>
            </div>
            <div className="text-sm text-slate-500">
              Demo v1.0
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* File Upload Section */}
          <div className="lg:col-span-3 mb-8">
            <FileUploader onFilesSelect={handleFilesSelect} />
          </div>

          {/* DICOM Viewer */}
          <div className="lg:col-span-2">
            <div className="mb-4 flex items-center gap-2">
              {files.length > 0 && (
                <div className="flex gap-2 items-center">
                  {files.map((f, i) => (
                    <button
                      key={f.name}
                      className={`px-3 py-1 rounded ${i === selectedIndex ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'}`}
                      onClick={() => setSelectedIndex(i)}
                    >
                      {f.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <DicomViewer
              file={files[selectedIndex] || null}
              annotations={files[selectedIndex] ? annotationsMap[files[selectedIndex].name] || [] : []}
              onAnnotationsChange={handleAnnotationsChange}
            />
          </div>

          {/* Annotations Panel */}
          <div className="lg:col-span-1">
            <AnnotationList
              annotations={files[selectedIndex] ? annotationsMap[files[selectedIndex].name] || [] : []}
              onDeleteAnnotation={handleDeleteAnnotation}
            />
            
            {/* File Info */}
            {files[selectedIndex] && (
              <div className="card p-4 mt-6">
                <h3 className="text-lg font-semibold text-slate-200 mb-3">
                  File Information
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Name:</span>
                    <span className="text-slate-300 truncate ml-2">
                      {files[selectedIndex].name}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Size:</span>
                    <span className="text-slate-300">
                      {(files[selectedIndex].size / 1024 / 1024).toFixed(2)} MB
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Type:</span>
                    <span className="text-slate-300">
                      {files[selectedIndex].name.toLowerCase().includes('.dcm') ? 'DICOM Medical Image' : files[selectedIndex].type || 'Unknown'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* DICOM Info Panel (placeholder for future metadata) */}
            {files[selectedIndex] && files[selectedIndex].name.toLowerCase().includes('.dcm') && (
              <div className="card p-4 mt-4">
                <h3 className="text-lg font-semibold text-slate-200 mb-3">
                  DICOM Metadata
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Status:</span>
                    <span className="text-green-400">Loaded</span>
                  </div>
                  <div className="text-slate-500 text-xs mt-2">
                    DICOM metadata will be displayed here when available
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 mt-16">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between text-sm text-slate-500">
            <div>
              Built with React, TypeScript, and Tailwind CSS
            </div>
            <div>
              Medical imaging demo inspired by IMAIOS e-Anatomy
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
