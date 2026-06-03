/**
 * KYC Document Upload Component
 * Handles drag-and-drop file upload, validation, preview, and progress tracking
 */

import { useState, useRef } from 'react';
import { trpc } from '@/lib/trpc';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, CheckCircle2, Upload, X, FileText, Image as ImageIcon } from 'lucide-react';

interface DocumentFile {
  id: string;
  name: string;
  type: string;
  size: number;
  file: File;
  preview?: string;
  uploadProgress: number;
  status: 'pending' | 'uploading' | 'completed' | 'error';
  error?: string;
  storageKey?: string;
  storageUrl?: string;
  uploadedAt?: string;
}

interface KYCDocumentUploadProps {
  documentType: 'business_license' | 'owner_id' | 'tax_certificate' | 'address_proof';
  required?: boolean;
  onUploadComplete?: (file: DocumentFile) => void;
  maxSize?: number; // in bytes
  acceptedFormats?: string[];
}

export function KYCDocumentUpload({
  documentType,
  required = true,
  onUploadComplete,
  maxSize = 10 * 1024 * 1024, // 10MB default
  acceptedFormats = ['pdf', 'jpg', 'jpeg', 'png'],
}: KYCDocumentUploadProps) {
  const [documents, setDocuments] = useState<DocumentFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getDocumentLabel = () => {
    switch (documentType) {
      case 'business_license':
        return 'Business License';
      case 'owner_id':
        return 'Owner ID';
      case 'tax_certificate':
        return 'Tax Certificate';
      case 'address_proof':
        return 'Address Proof';
      default:
        return 'Document';
    }
  };

  const getDocumentDescription = () => {
    switch (documentType) {
      case 'business_license':
        return 'Upload a clear copy of your business license or registration certificate';
      case 'owner_id':
        return 'Upload a clear copy of your government-issued ID (passport, national ID, etc.)';
      case 'tax_certificate':
        return 'Upload your tax registration certificate or tax ID document';
      case 'address_proof':
        return 'Upload proof of business address (utility bill, lease agreement, etc.)';
      default:
        return 'Upload the required document';
    }
  };

  const validateFile = (file: File): string | null => {
    // Check file size
    if (file.size > maxSize) {
      return `File size exceeds ${maxSize / 1024 / 1024}MB limit`;
    }

    // Check file type
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (!extension || !acceptedFormats.includes(extension)) {
      return `File format not supported. Accepted: ${acceptedFormats.join(', ')}`;
    }

    return null;
  };

  const handleFiles = (files: FileList | null) => {
    if (!files) return;

    setError(null);
    const newDocuments: DocumentFile[] = [];

    Array.from(files).forEach((file) => {
      const validationError = validateFile(file);

      if (validationError) {
        setError(validationError);
        return;
      }

      const id = `${Date.now()}-${Math.random()}`;
      const newDoc: DocumentFile = {
        id,
        name: file.name,
        type: file.type,
        size: file.size,
        file,
        uploadProgress: 0,
        status: 'pending',
      };

      // Generate preview for images
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          newDoc.preview = e.target?.result as string;
          setDocuments((prev) => [...prev, newDoc]);
        };
        reader.readAsDataURL(file);
      } else {
        newDocuments.push(newDoc);
      }
    });

    setDocuments((prev) => [...prev, ...newDocuments]);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files);
  };

  // Use tRPC mutation for document removal
  const removeMutation = trpc.documentUpload.removeDocument.useMutation();

  const handleRemoveDocument = async (id: string) => {
    const doc = documents.find((d) => d.id === id);
    if (!doc) return;

    try {
      // If document has storage key, remove from server
      if (doc.storageKey) {
        await removeMutation.mutateAsync({
          documentType,
          storageKey: doc.storageKey,
        });
      }

      // Remove from local state
      setDocuments((prev) => prev.filter((d) => d.id !== id));
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to remove document';
      setError(errorMsg);
    }
  };

  // Use tRPC mutation for document upload
  const uploadMutation = trpc.documentUpload.uploadDocument.useMutation();

  const handleUpload = async (id: string) => {
    const doc = documents.find((d) => d.id === id);
    if (!doc) return;

    // Update status to uploading
    setDocuments((prev) =>
      prev.map((d) => (d.id === id ? { ...d, status: 'uploading' as const, uploadProgress: 0 } : d))
    );

    try {
      // Read file as base64
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const base64Data = (e.target?.result as string).split(',')[1] || '';

          // Simulate progress while uploading
          const progressInterval = setInterval(() => {
            setDocuments((prev) =>
              prev.map((d) => {
                if (d.id === id && d.uploadProgress < 90) {
                  return { ...d, uploadProgress: d.uploadProgress + Math.random() * 20 };
                }
                return d;
              })
            );
          }, 200);

          // Upload via tRPC
          const result = await uploadMutation.mutateAsync({
            documentType,
            fileName: doc.name,
            mimeType: doc.type,
            fileSize: doc.size,
            fileData: base64Data,
          });

          clearInterval(progressInterval);

          // Mark as completed with storage metadata
          setDocuments((prev) =>
            prev.map((d) =>
              d.id === id
                ? {
                    ...d,
                    status: 'completed' as const,
                    uploadProgress: 100,
                    storageKey: result.document.storageKey,
                    storageUrl: result.document.storageUrl,
                    uploadedAt: result.document.uploadedAt,
                  }
                : d
            )
          );

          onUploadComplete?.({
            ...doc,
            storageKey: result.document.storageKey,
            storageUrl: result.document.storageUrl,
            uploadedAt: result.document.uploadedAt,
          });
        } catch (err) {
          const errorMsg = err instanceof Error ? err.message : 'Upload failed';
          setDocuments((prev) =>
            prev.map((d) => (d.id === id ? { ...d, status: 'error' as const, error: errorMsg } : d))
          );
        }
      };
      reader.readAsDataURL(doc.file);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Upload failed';
      setDocuments((prev) =>
        prev.map((d) => (d.id === id ? { ...d, status: 'error' as const, error: errorMsg } : d))
      );
    }
  };

  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) {
      return <ImageIcon className="w-5 h-5" />;
    }
    return <FileText className="w-5 h-5" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {getDocumentLabel()}
          {required && <span className="text-red-500">*</span>}
        </CardTitle>
        <CardDescription>{getDocumentDescription()}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Error Alert */}
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Drag and Drop Area */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
            isDragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={acceptedFormats.map((f) => `.${f}`).join(',')}
            onChange={handleFileSelect}
            className="hidden"
          />

          <Upload className="w-8 h-8 mx-auto mb-2 text-gray-400" />
          <p className="font-medium text-gray-700 mb-1">Drag and drop your file here</p>
          <p className="text-sm text-gray-600 mb-4">or</p>
          <Button
            type="button"
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            className="mx-auto"
          >
            Choose File
          </Button>
          <p className="text-xs text-gray-500 mt-4">
            Supported formats: {acceptedFormats.join(', ')} • Max size: {formatFileSize(maxSize)}
          </p>
        </div>

        {/* Uploaded Documents */}
        {documents.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-medium text-sm">Uploaded Documents</h4>
            {documents.map((doc) => (
              <div key={doc.id} className="border rounded-lg p-3 space-y-2">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3 flex-1">
                    {doc.preview ? (
                      <img src={doc.preview} alt={doc.name} className="w-12 h-12 rounded object-cover" />
                    ) : (
                      <div className="w-12 h-12 bg-gray-100 rounded flex items-center justify-center">
                        {getFileIcon(doc.type)}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{doc.name}</p>
                      <p className="text-xs text-gray-600">{formatFileSize(doc.size)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {doc.status === 'completed' && (
                      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        Done
                      </Badge>
                    )}
                    {doc.status === 'error' && (
                      <Badge variant="destructive">Error</Badge>
                    )}
                    {doc.status !== 'completed' && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleRemoveDocument(doc.id)}
                        disabled={doc.status === 'uploading' || removeMutation.isPending}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>

                {/* Upload Progress */}
                {doc.status === 'uploading' && (
                  <div className="space-y-1">
                    <Progress value={doc.uploadProgress} className="h-2" />
                    <p className="text-xs text-gray-600">{doc.uploadProgress}% uploaded</p>
                  </div>
                )}

                {/* Error Message */}
                {doc.status === 'error' && doc.error && (
                  <p className="text-xs text-red-600">{doc.error}</p>
                )}

                {/* Retry Button for Errors */}
                {doc.status === 'error' && (
                  <Button
                    size="sm"
                    onClick={() => handleUpload(doc.id)}
                    disabled={uploadMutation.isPending}
                    className="w-full"
                  >
                    <Upload className="w-3 h-3 mr-1" />
                    Retry Upload
                  </Button>
                )}

                {/* Upload Button */}
                {doc.status === 'pending' && (
                  <Button
                    size="sm"
                    onClick={() => handleUpload(doc.id)}
                    disabled={uploadMutation.isPending}
                    className="w-full"
                  >
                    <Upload className="w-3 h-3 mr-1" />
                    {uploadMutation.isPending ? 'Uploading...' : 'Upload'}
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
