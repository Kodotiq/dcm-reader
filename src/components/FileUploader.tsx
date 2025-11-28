import React, { useCallback, useState } from 'react';
import { Upload, FileIcon } from 'lucide-react';

interface FileUploaderProps {
  onFileSelect: (file: File) => void;
}

export const FileUploader: React.FC<FileUploaderProps> = ({ onFileSelect }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);

      const files = Array.from(e.dataTransfer.files);
      const dicomFile = files.find(
        (file) => file.name.endsWith('.dcm') || file.name.endsWith('.DCM')
      );

      if (dicomFile) {
        setSelectedFileName(dicomFile.name);
        onFileSelect(dicomFile);
      } else {
        alert('Please select a valid DICOM (.dcm) file');
      }
    },
    [onFileSelect]
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        setSelectedFileName(file.name);
        onFileSelect(file);
      }
    },
    [onFileSelect]
  );

  return (
    <div className="w-full max-w-2xl mx-auto p-6">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          relative border-2 border-dashed rounded-lg p-12 text-center
          transition-all duration-300 ease-in-out
          ${
            isDragging
              ? 'border-blue-500 bg-blue-500/10 scale-105'
              : 'border-slate-600 bg-slate-800/50 hover:border-slate-500 hover:bg-slate-800'
          }
        `}
      >
        <input
          type="file"
          accept=".dcm,.DCM"
          onChange={handleFileInput}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          id="file-input"
        />
        
        <div className="flex flex-col items-center gap-4">
          <div className={`
            p-4 rounded-full transition-colors duration-300
            ${isDragging ? 'bg-blue-500/20' : 'bg-slate-700/50'}
          `}>
            <Upload 
              className={`w-12 h-12 transition-colors duration-300 ${
                isDragging ? 'text-blue-400' : 'text-slate-400'
              }`} 
            />
          </div>
          
          <div>
            <p className="text-xl font-semibold text-slate-200 mb-2">
              {selectedFileName ? 'File Selected' : 'Drop DICOM file here'}
            </p>
            <p className="text-sm text-slate-400">
              or click to browse (.dcm files)
            </p>
          </div>

          {selectedFileName && (
            <div className="flex items-center gap-2 mt-4 px-4 py-2 bg-blue-500/20 rounded-lg border border-blue-500/30">
              <FileIcon className="w-5 h-5 text-blue-400" />
              <span className="text-sm font-medium text-blue-300">
                {selectedFileName}
              </span>
            </div>
          )}
        </div>
      </div>

      <p className="text-xs text-slate-500 text-center mt-4">
        Need a sample? Download from{' '}
        <a
          href="https://www.rubomedical.com/dicom_files/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-400 hover:text-blue-300 underline"
        >
          Sample DICOM Files
        </a>
        {' '}or{' '}
        <a
          href="https://barre.dev/medical/samples/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-400 hover:text-blue-300 underline"
        >
          Medical Image Samples
        </a>
      </p>
    </div>
  );
};
