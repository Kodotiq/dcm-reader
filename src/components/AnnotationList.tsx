import React from 'react';
import type { Annotation } from './DicomViewer';
import { MapPin, X } from 'lucide-react';

interface AnnotationListProps {
  annotations: Annotation[];
  onDeleteAnnotation: (id: string) => void;
}

export const AnnotationList: React.FC<AnnotationListProps> = ({
  annotations,
  onDeleteAnnotation,
}) => {
  if (annotations.length === 0) {
    return (
      <div className="card p-6 text-center">
        <div className="text-slate-400 text-sm">No annotations yet</div>
        <div className="text-slate-500 text-xs mt-1">
          Click on the image to add annotations
        </div>
      </div>
    );
  }

  return (
    <div className="card p-4">
      <h3 className="text-lg font-semibold text-slate-200 mb-4 flex items-center gap-2">
        <MapPin className="w-5 h-5 text-red-500" />
        Annotations ({annotations.length})
      </h3>
      
      <div className="space-y-3">
        {annotations.map((annotation, index) => (
          <div
            key={annotation.id}
            className="flex items-center justify-between p-3 bg-slate-700/50 rounded-lg border border-slate-600"
          >
            <div className="flex-1">
              <div className="text-sm font-medium text-slate-200">
                Annotation #{index + 1}
              </div>
              <div className="text-xs text-slate-400 mt-1">
                Position: ({Math.round(annotation.x)}, {Math.round(annotation.y)})
              </div>
              {annotation.text && (
                <div className="text-sm text-slate-300 mt-2 bg-slate-800 p-2 rounded">
                  "{annotation.text}"
                </div>
              )}
            </div>
            
            <button
              onClick={() => onDeleteAnnotation(annotation.id)}
              className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-400/10 rounded transition-colors"
              title="Delete annotation"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};