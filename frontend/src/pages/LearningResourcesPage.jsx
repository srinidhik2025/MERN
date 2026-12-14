import React, { useEffect, useState } from 'react';
import { Upload, FileText, Image as ImageIcon, Download, Trash2, Bot, Lock, Globe, Users } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { AppLayout } from '../components/layout/AppLayout';
import { Badge, Button, Card, Dialog, EmptyState, Input, Label, MarkdownLite, Select, Textarea } from '../components/ui';

export default function LearningResourcesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploadOpen, setUploadOpen] = useState(false);

  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [skillCategory, setSkillCategory] = useState('Programming & Tech');
  const [visibility, setVisibility] = useState('public');
  const [uploading, setUploading] = useState(false);

  const [summaryModal, setSummaryModal] = useState(null);
  const [previewResource, setPreviewResource] = useState(null);

  const loadResources = async () => {
    setLoading(true);
    try {
      const res = await api.get('/resources');
      setResources(res.data.data.resources || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResources();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return toast({ title: 'Select a PDF or image file', type: 'error' });
    if (file.size > 5 * 1024 * 1024) {
      return toast({ title: 'File exceeds 5 MB limit', type: 'error' });
    }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('title', title || file.name);
      fd.append('description', description);
      fd.append('skillCategory', skillCategory);
      fd.append('visibility', visibility);

      await api.post('/resources', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast({ title: 'Resource uploaded & secured!', type: 'success' });
      setUploadOpen(false);
      setFile(null);
      setTitle('');
      setDescription('');
      loadResources();
    } catch (err) {
      toast({ title: 'Upload failed', description: err.message, type: 'error' });
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (r) => {
    try {
      const res = await api.post(`/resources/${r._id}/download`);
      window.open(res.data.data.fileUrl, '_blank', 'noopener,noreferrer');
      loadResources();
    } catch (err) {
      toast({ title: 'Download error', description: err.message, type: 'error' });
    }
  };

  const handleSummarize = async (r) => {
    try {
      const res = await api.post('/ai/summarize-resource', { resourceId: r._id });
      setSummaryModal({ title: r.title, summary: res.data.data.summary });
    } catch (err) {
      toast({ title: 'AI Summarize failed', description: err.message, type: 'error' });
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/resources/${id}`);
      toast({ title: 'Resource deleted', type: 'info' });
      loadResources();
    } catch (err) {
      toast({ title: 'Delete failed', description: err.message, type: 'error' });
    }
  };

  return (
    <AppLayout title="Learning Resources">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">Shared Learning Materials</h2>
            <p className="text-sm text-slate-500">
              Upload PDFs & study diagrams (max 5 MB) with strict MIME verification and sharing permissions.
            </p>
          </div>
          <Button onClick={() => setUploadOpen(true)}>
            <Upload className="h-4 w-4" /> Upload Resource
          </Button>
        </div>

        {loading ? (
          <Card className="h-40 animate-pulse bg-slate-100" />
        ) : resources.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No learning resources yet"
            description="Upload study PDFs or visual cheatsheets to share with your learning partners."
            action={<Button onClick={() => setUploadOpen(true)}>Upload Resource</Button>}
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {resources.map((r) => {
              const isOwner = String(r.uploader?._id || r.uploader) === String(user?._id);
              return (
                <Card key={r._id} className="p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <Badge variant={r.resourceType === 'pdf' ? 'indigo' : 'purple'}>
                        {r.resourceType === 'pdf' ? <FileText className="h-3 w-3" /> : <ImageIcon className="h-3 w-3" />}
                        {r.resourceType.toUpperCase()}
                      </Badge>
                      <Badge variant="slate">
                        {r.visibility === 'public' ? <Globe className="h-3 w-3" /> : r.visibility === 'shared' ? <Users className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                        {r.visibility}
                      </Badge>
                    </div>
                    <h3 className="mt-3 font-bold text-slate-900">{r.title}</h3>
                    <p className="mt-1 text-xs text-slate-500">{r.skillCategory} • {(r.fileSize / 1024).toFixed(0)} KB</p>
                    {r.description && <p className="mt-2 text-sm text-slate-600 line-clamp-2">{r.description}</p>}
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex gap-1.5">
                      <Button size="sm" variant="outline" onClick={() => setPreviewResource(r)}>
                        Preview
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleDownload(r)}>
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => handleSummarize(r)} title="AI Summarize">
                        <Bot className="h-4 w-4 text-indigo-600" />
                      </Button>
                    </div>
                    {isOwner && (
                      <Button size="sm" variant="ghost" className="text-rose-600" onClick={() => handleDelete(r._id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        <Dialog open={uploadOpen} onClose={() => setUploadOpen(false)} title="Upload Learning Resource">
          <form onSubmit={handleUpload} className="space-y-4">
            <div>
              <Label>Title</Label>
              <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Python Cheat Sheet" />
            </div>
            <div>
              <Label>File (PDF, PNG, JPG, WEBP — Max 5 MB)</Label>
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="w-full text-sm text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-indigo-50 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-indigo-700"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Category</Label>
                <Select value={skillCategory} onChange={(e) => setSkillCategory(e.target.value)}>
                  <option>Programming & Tech</option>
                  <option>UI/UX & Design</option>
                  <option>Data Science & AI</option>
                  <option>Web & Mobile Dev</option>
                  <option>Career & Soft Skills</option>
                </Select>
              </div>
              <div>
                <Label>Sharing Visibility</Label>
                <Select value={visibility} onChange={(e) => setVisibility(e.target.value)}>
                  <option value="public">Public (Community)</option>
                  <option value="private">Private (Only Me)</option>
                </Select>
              </div>
            </div>
            <div>
              <Label>Description</Label>
              <Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setUploadOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={uploading}>{uploading ? 'Uploading...' : 'Upload'}</Button>
            </div>
          </form>
        </Dialog>

        <Dialog open={Boolean(summaryModal)} onClose={() => setSummaryModal(null)} title={`AI Summary: ${summaryModal?.title}`} maxWidth="max-w-2xl">
          <MarkdownLite content={summaryModal?.summary || ''} />
        </Dialog>

        <Dialog open={Boolean(previewResource)} onClose={() => setPreviewResource(null)} title={previewResource?.title} maxWidth="max-w-3xl">
          {previewResource?.resourceType === 'image' ? (
            <img src={previewResource.fileUrl} alt={previewResource.title} className="max-h-[65vh] mx-auto rounded-xl" />
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-slate-600">{previewResource?.description || 'PDF Document ready for download.'}</p>
              <Button onClick={() => handleDownload(previewResource)}>
                <Download className="h-4 w-4" /> Open / Download PDF
              </Button>
            </div>
          )}
        </Dialog>
      </div>
    </AppLayout>
  );
}
