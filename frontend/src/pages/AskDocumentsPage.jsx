import React, { useEffect, useState } from 'react';
import { FileSearch, Upload, Send, ShieldCheck, FileText, Sparkles } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { AppLayout } from '../components/layout/AppLayout';
import { Badge, Button, Card, Input, Label, MarkdownLite, Select } from '../components/ui';

export default function AskDocumentsPage() {
  const { toast } = useToast();
  const [documents, setDocuments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [question, setQuestion] = useState('');
  const [answerData, setAnswerData] = useState(null);
  const [asking, setAsking] = useState(false);

  const [file, setFile] = useState(null);
  const [docTitle, setDocTitle] = useState('');
  const [visibility, setVisibility] = useState('private');
  const [indexing, setIndexing] = useState(false);

  const loadDocuments = async () => {
    try {
      const res = await api.get('/rag/documents');
      setDocuments(res.data.data.documents || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  const handleUploadAndIndex = async (e) => {
    e.preventDefault();
    if (!file) return toast({ title: 'Please choose a PDF file', type: 'error' });
    if (file.size > 5 * 1024 * 1024) return toast({ title: 'PDF must be under 5 MB', type: 'error' });

    setIndexing(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('title', docTitle || file.name);
      fd.append('visibility', visibility);

      const res = await api.post('/rag/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast({
        title: 'PDF Indexed for RAG!',
        description: `Chunked into ${res.data.data.rag?.chunkCount || 1} vectors in isolated tenant namespace.`,
        type: 'success',
      });
      setFile(null);
      setDocTitle('');
      loadDocuments();
    } catch (err) {
      toast({ title: 'Indexing failed', description: err.message, type: 'error' });
    } finally {
      setIndexing(false);
    }
  };

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;
    setAsking(true);
    try {
      const res = await api.post('/rag/ask', {
        question,
        resourceId: selectedDocId || null,
      });
      setAnswerData(res.data.data);
    } catch (err) {
      toast({ title: 'Query failed', description: err.message, type: 'error' });
    } finally {
      setAsking(false);
    }
  };

  return (
    <AppLayout title="Ask Your Learning Documents">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">Ask Your Learning Documents (RAG)</h2>
            <p className="text-sm text-slate-500">
              Upload PDFs, chunk & embed into Pinecone / isolated vector storage, and query with strict tenant isolation.
            </p>
          </div>
          <Badge variant="emerald" className="w-fit">
            <ShieldCheck className="h-3.5 w-3.5" /> Tenant-Isolated Vector Access
          </Badge>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Upload & Indexed Docs */}
          <div className="lg:col-span-5 space-y-5">
            <Card className="p-5">
              <h3 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
                <Upload className="h-4 w-4 text-indigo-600" /> Index New Study PDF
              </h3>
              <form onSubmit={handleUploadAndIndex} className="space-y-3">
                <div>
                  <Label>Document Title</Label>
                  <Input
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    placeholder="e.g., MERN Security Architecture Notes"
                  />
                </div>
                <div>
                  <Label>PDF File (Max 5 MB)</Label>
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="w-full text-sm text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-indigo-50 file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-indigo-700"
                  />
                </div>
                <div>
                  <Label>Access Scope</Label>
                  <Select value={visibility} onChange={(e) => setVisibility(e.target.value)}>
                    <option value="private">Private (Only My Tenant)</option>
                    <option value="public">Public (Community Accessible)</option>
                  </Select>
                </div>
                <Button type="submit" disabled={indexing} className="w-full">
                  {indexing ? 'Extracting & Embedding...' : 'Upload & Index PDF'}
                </Button>
              </form>
            </Card>

            <Card className="p-5">
              <h3 className="font-bold text-slate-900 mb-3">
                Accessible Indexed Documents ({documents.length})
              </h3>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {documents.length === 0 ? (
                  <p className="text-xs text-slate-500">No indexed PDFs yet.</p>
                ) : (
                  documents.map((doc) => (
                    <div
                      key={doc._id}
                      onClick={() => setSelectedDocId(selectedDocId === doc._id ? '' : doc._id)}
                      className={`cursor-pointer rounded-xl border p-3 transition ${
                        selectedDocId === doc._id
                          ? 'border-indigo-400 bg-indigo-50/60'
                          : 'border-slate-100 bg-slate-50 hover:border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-xs text-slate-900 flex items-center gap-1.5 truncate">
                          <FileText className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                          {doc.title}
                        </span>
                        <Badge variant="slate">{doc.chunkCount} chunks</Badge>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Visibility: {doc.visibility} • Namespace: {doc.ragNamespace || 'tenant'}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>

          {/* Query & Grounded Answer */}
          <div className="lg:col-span-7 space-y-5">
            <Card className="p-6">
              <form onSubmit={handleAsk} className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="mb-0">Ask a Question Across Your Documents</Label>
                  <span className="text-xs text-indigo-600 font-medium">
                    {selectedDocId ? 'Filtering 1 selected PDF' : 'Searching all accessible PDFs'}
                  </span>
                </div>
                <div className="flex gap-2">
                  <Input
                    required
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="e.g., What are the best practices for REST API status codes?"
                  />
                  <Button type="submit" disabled={asking}>
                    <Send className="h-4 w-4" />
                    {asking ? 'Searching...' : 'Ask'}
                  </Button>
                </div>
              </form>
            </Card>

            <Card className="p-6 min-h-[340px]">
              {!answerData ? (
                <div className="h-60 flex flex-col items-center justify-center text-center text-slate-400">
                  <FileSearch className="h-10 w-10 mb-2 text-indigo-300" />
                  <p className="text-sm font-medium text-slate-600">Grounded RAG Answers & Citations</p>
                  <p className="text-xs mt-1 max-w-sm">
                    Ask a question above to retrieve top matching document chunks and synthesize an accurate answer.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <span className="font-bold text-slate-900 flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-indigo-600" /> Grounded Response
                    </span>
                    <Badge variant="violet">{answerData.vectorBackend}</Badge>
                  </div>

                  <MarkdownLite content={answerData.answer} />

                  {answerData.sources?.length > 0 && (
                    <div className="pt-4 border-t border-slate-100 space-y-2.5">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Retrieved Source Documents ({answerData.sources.length})
                      </h4>
                      {answerData.sources.map((src, i) => (
                        <div key={i} className="rounded-xl bg-slate-50 border border-slate-200/70 p-3 text-xs">
                          <div className="flex items-center justify-between font-semibold text-slate-800">
                            <span>
                              {src.title} (Chunk #{src.chunkIndex + 1})
                            </span>
                            <Badge variant="indigo">Similarity: {src.score}</Badge>
                          </div>
                          <p className="mt-1.5 text-slate-600 leading-relaxed">{src.excerpt}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
