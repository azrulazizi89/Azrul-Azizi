import React, { useState, useRef, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { AppData, Student, DSKPTopic, ClassRoom } from '../types';
import { 
  UserPlus, 
  Upload, 
  FileText, 
  ChevronRight, 
  ArrowLeft, 
  Search, 
  Loader2, 
  Users, 
  Edit2, 
  Trash2, 
  X, 
  GraduationCap, 
  Share2, 
  Mail, 
  Copy, 
  Check, 
  Info, 
  ClipboardList, 
  ClipboardCheck,
  Camera,
  RefreshCcw
} from 'lucide-react';
import { parseStudentListFromPDF, parseDSKPFromPDF } from '../services/geminiService';

interface Props {
  data: AppData;
  onAddStudent: (student: Student) => void;
  onUpdateStudent: (student: Student) => void;
  onDeleteStudent: (studentId: string) => void;
  onBulkStudents: (students: Student[]) => void;
  onAddDSKP: (subject: string, topics: DSKPTopic[]) => void;
  onUpdateClass: (updatedClass: ClassRoom) => void;
}

const ClassDetailView: React.FC<Props> = ({ data, onAddStudent, onUpdateStudent, onDeleteStudent, onBulkStudents, onAddDSKP, onUpdateClass }) => {
  const { classId } = useParams<{ classId: string }>();
  const cls = data.classes.find(c => c.id === classId);
  const students = data.students.filter(s => s.classId === classId);
  const assessments = data.assessments.filter(a => students.map(s => s.id).includes(a.studentId));
  
  const [activeTab, setActiveTab] = useState<'students' | 'sharing'>('students');
  const [searchQuery, setSearchQuery] = useState('');
  const [isParsingStudents, setIsParsingStudents] = useState(false);
  const [isParsingDSKP, setIsParsingDSKP] = useState(false);
  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [newCollaborator, setNewCollaborator] = useState('');
  const [copied, setCopied] = useState(false);

  // Photo Update State
  const [photoStudent, setPhotoStudent] = useState<Student | null>(null);
  const [showPhotoChoice, setShowPhotoChoice] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [studentForm, setStudentForm] = useState({ name: '', enrolledSubjects: [] as string[] });

  const studentPdfRef = useRef<HTMLInputElement>(null);
  const dskpPdfRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  if (!cls) return <div className="p-20 text-center">Class not found</div>;

  const handleStudentPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsParsingStudents(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = (reader.result as string).split(',')[1];
      const names = await parseStudentListFromPDF(base64);
      const newStudents = names.map(name => ({
        id: crypto.randomUUID(),
        classId: cls.id,
        name,
        enrolledSubjects: data.teacher?.subjects || []
      }));
      onBulkStudents(newStudents);
      setIsParsingStudents(false);
    };
    reader.readAsDataURL(file);
  };

  const handleDSKPPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedSubject) return;

    setIsParsingDSKP(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = (reader.result as string).split(',')[1];
      const topics = await parseDSKPFromPDF(base64, selectedSubject);
      onAddDSKP(selectedSubject, topics);
      setIsParsingDSKP(false);
      setShowSubjectModal(false);
    };
    reader.readAsDataURL(file);
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        setShowCamera(true);
        setShowPhotoChoice(false);
      }
    } catch (err) {
      alert("Could not access camera. Please ensure permissions are granted.");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setShowCamera(false);
  };

  const capturePhoto = () => {
    if (videoRef.current && photoStudent) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0);
        onUpdateStudent({ ...photoStudent, photoUrl: canvas.toDataURL('image/jpeg') });
        stopCamera();
        setPhotoStudent(null);
      }
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && photoStudent) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onUpdateStudent({ ...photoStudent, photoUrl: reader.result as string });
        setPhotoStudent(null);
      };
      reader.readAsDataURL(file);
    }
    setShowPhotoChoice(false);
  };

  const openPhotoChoice = (e: React.MouseEvent, student: Student) => {
    e.preventDefault();
    e.stopPropagation();
    setPhotoStudent(student);
    setShowPhotoChoice(true);
  };

  const handleAddCollaborator = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCollaborator.includes('@')) {
      alert("Please enter a valid email address.");
      return;
    }
    const collaborators = cls.collaborators || [];
    if (collaborators.includes(newCollaborator)) {
      alert("This teacher is already invited!");
      return;
    }
    onUpdateClass({
      ...cls,
      collaborators: [...collaborators, newCollaborator]
    });
    setNewCollaborator('');
  };

  const generateSyncCode = () => {
    const payload = {
      sharedClass: cls,
      sharedStudents: students,
      sharedAssessments: assessments,
      timestamp: new Date().toISOString()
    };
    return btoa(JSON.stringify(payload));
  };

  const handleCopyCode = () => {
    const code = generateSyncCode();
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const openEditStudent = (e: React.MouseEvent, student: Student) => {
    e.preventDefault();
    e.stopPropagation();
    setEditingStudent(student);
    setStudentForm({ name: student.name, enrolledSubjects: student.enrolledSubjects });
  };

  const handleUpdateStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingStudent) {
      onUpdateStudent({
        ...editingStudent,
        name: studentForm.name,
        enrolledSubjects: studentForm.enrolledSubjects
      });
    }
    setEditingStudent(null);
  };

  const toggleEnrolledSubject = (subj: string) => {
    setStudentForm(prev => ({
      ...prev,
      enrolledSubjects: prev.enrolledSubjects.includes(subj)
        ? prev.enrolledSubjects.filter(s => s !== subj)
        : [...prev.enrolledSubjects, subj]
    }));
  };

  const handleDeleteStudent = (e: React.MouseEvent, studentId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (confirm('Delete this student and all their assessment data?')) {
      onDeleteStudent(studentId);
    }
  };

  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <Link to="/" className="inline-flex items-center text-slate-500 hover:text-blue-600 mb-6 transition-colors font-bold group">
        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center mr-3 group-hover:bg-blue-100 transition-colors">
          <ArrowLeft size={16} />
        </div>
        Back to Dashboard
      </Link>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div>
          <div className="flex items-center space-x-3 mb-2">
            <h1 className="text-4xl font-black text-slate-900">{cls.name}</h1>
            {cls.teacherId !== data.teacher?.id && (
              <span className="px-3 py-1 bg-amber-100 text-amber-700 text-[10px] font-black uppercase tracking-widest rounded-full sticker">Shared Class</span>
            )}
          </div>
          <div className="flex items-center space-x-4">
            <span className="flex items-center text-slate-500 font-bold">
              <Users size={18} className="mr-2" />
              {students.length} Students
            </span>
            <span className="text-slate-300">|</span>
            <span className="text-slate-500 font-bold">{cls.academicYear}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link 
            to={`/class/${cls.id}/bulk-assess`}
            className="flex-1 md:flex-none flex items-center justify-center space-x-2 bg-emerald-600 text-white px-6 py-3 rounded-xl font-black hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 sticker border-b-4 border-emerald-800 active:translate-y-1 active:border-b-0"
          >
            <ClipboardCheck size={20} />
            <span>Group Assess</span>
          </Link>

          <button 
            onClick={() => setShowSubjectModal(true)}
            className="flex-1 md:flex-none flex items-center justify-center space-x-2 bg-indigo-50 text-indigo-700 px-5 py-3 rounded-xl font-bold hover:bg-indigo-100 transition-colors border-2 border-indigo-100"
          >
            <FileText size={20} />
            <span>Upload DSKP</span>
          </button>
          
          <button 
            onClick={() => studentPdfRef.current?.click()}
            disabled={isParsingStudents}
            className="flex-1 md:flex-none flex items-center justify-center space-x-2 bg-blue-50 text-blue-700 px-5 py-3 rounded-xl font-bold hover:bg-blue-100 transition-colors border-2 border-blue-100 disabled:opacity-50"
          >
            {isParsingStudents ? <Loader2 className="animate-spin" size={20} /> : <Upload size={20} />}
            <span>{isParsingStudents ? 'Extracting...' : 'Upload Student List'}</span>
          </button>
          
          <input 
            type="file" 
            ref={studentPdfRef} 
            className="hidden" 
            accept=".pdf" 
            onChange={handleStudentPdf} 
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex space-x-6 mb-6 border-b border-slate-100">
        <button 
          onClick={() => setActiveTab('students')}
          className={`pb-4 px-2 text-sm font-black uppercase tracking-widest transition-all relative ${
            activeTab === 'students' ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          Student List
          {activeTab === 'students' && <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-600 rounded-full"></div>}
        </button>
        <button 
          onClick={() => setActiveTab('sharing')}
          className={`pb-4 px-2 text-sm font-black uppercase tracking-widest transition-all relative ${
            activeTab === 'sharing' ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          Pairing Teachers
          {activeTab === 'sharing' && <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-600 rounded-full"></div>}
        </button>
      </div>

      {activeTab === 'students' ? (
        <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-6 border-b border-slate-100 bg-slate-50/30 flex items-center">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" 
                placeholder="Find a student..."
                className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:outline-none font-medium"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {filteredStudents.length === 0 ? (
            <div className="p-24 text-center">
              <div className="bg-slate-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                <Users className="text-slate-200" size={32} />
              </div>
              <p className="text-slate-400 font-bold text-lg">Your class list is empty.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredStudents.map((student) => (
                <div key={student.id} className="relative group">
                  <Link 
                    to={`/student/${student.id}`}
                    className="flex items-center justify-between p-6 hover:bg-slate-50/80 transition-all group"
                  >
                    <div className="flex items-center space-x-5">
                      <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-black text-xl shadow-inner border border-blue-100 sticker relative overflow-hidden">
                        {student.photoUrl ? (
                          <img src={student.photoUrl} alt={student.name} className="w-full h-full object-cover rounded-xl" />
                        ) : student.name.charAt(0)}
                        
                        {/* Quick Camera Overlay */}
                        <button 
                          onClick={(e) => openPhotoChoice(e, student)}
                          className="absolute inset-0 bg-blue-600/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white"
                        >
                          <Camera size={20} />
                        </button>
                      </div>
                      <div>
                        <h3 className="font-black text-xl text-slate-800 group-hover:text-blue-600 transition-colors">{student.name}</h3>
                        <p className="text-sm text-slate-400 font-bold uppercase tracking-widest mt-1">{student.enrolledSubjects.slice(0, 3).join(' • ')}{student.enrolledSubjects.length > 3 ? '...' : ''}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-6">
                      <div className="hidden md:flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={(e) => openPhotoChoice(e, student)}
                          className="p-3 bg-white text-slate-400 hover:text-emerald-600 shadow-sm border border-slate-100 rounded-xl transition-all"
                          title="Update Photo"
                        >
                          <Camera size={18} />
                        </button>
                        <button 
                          onClick={(e) => openEditStudent(e, student)}
                          className="p-3 bg-white text-slate-400 hover:text-blue-600 shadow-sm border border-slate-100 rounded-xl transition-all"
                          title="Edit Student"
                        >
                          <Edit2 size={18} />
                        </button>
                        <button 
                          onClick={(e) => handleDeleteStudent(e, student.id)}
                          className="p-3 bg-white text-slate-400 hover:text-red-600 shadow-sm border border-slate-100 rounded-xl transition-all"
                          title="Delete Student"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                      <div className="w-10 h-10 bg-slate-50 rounded-full flex items-center justify-center text-slate-300 group-hover:bg-blue-600 group-hover:text-white transition-all shadow-sm">
                        <ChevronRight size={24} strokeWidth={3} />
                      </div>
                    </div>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Pairing Section */}
          <div className="bg-white rounded-[2rem] p-10 border-2 border-slate-100 shadow-sm relative overflow-hidden">
            <div className="flex items-center space-x-3 mb-6">
              <Mail className="text-blue-600" size={28} />
              <h3 className="text-2xl font-black text-slate-800">Pairing Teachers</h3>
            </div>
            <p className="text-slate-500 mb-8 font-medium">Add pairing teachers to keep track of shared students. They will appear in your collaborator list.</p>
            
            <form onSubmit={handleAddCollaborator} className="flex space-x-3 mb-10">
              <input 
                type="email" 
                required
                placeholder="Enter teacher email..."
                className="flex-1 px-6 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-blue-500 focus:outline-none font-bold text-lg"
                value={newCollaborator}
                onChange={e => setNewCollaborator(e.target.value)}
              />
              <button 
                type="submit"
                className="bg-blue-600 text-white px-8 py-4 rounded-2xl font-black shadow-xl shadow-blue-100 hover:bg-blue-700 transition-all active:scale-95"
              >
                Invite
              </button>
            </form>

            <div className="space-y-4">
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Invited Collaborators</h4>
              {cls.collaborators?.length ? (
                cls.collaborators.map(email => (
                  <div key={email} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center border border-slate-200 text-slate-400">
                        <UserPlus size={18} />
                      </div>
                      <span className="font-bold text-slate-700">{email}</span>
                    </div>
                    <button 
                      onClick={() => onUpdateClass({ ...cls, collaborators: cls.collaborators?.filter(e => e !== email) })}
                      className="text-slate-300 hover:text-red-500"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))
              ) : (
                <div className="p-10 border-2 border-dashed border-slate-100 rounded-3xl text-center">
                  <p className="text-slate-300 font-bold italic">No other teachers invited yet.</p>
                </div>
              )}
            </div>
          </div>

          {/* Sync Code Section */}
          <div className="bg-amber-50 rounded-[2rem] p-10 border-4 border-dashed border-amber-200 relative">
            <div className="flex items-center space-x-3 mb-6">
              <Share2 className="text-amber-600" size={28} />
              <h3 className="text-2xl font-black text-amber-800">Share Record Book</h3>
            </div>
            <div className="bg-white p-6 rounded-3xl border border-amber-100 shadow-sm mb-8">
              <div className="flex items-start space-x-3 mb-4 text-amber-700">
                <Info size={24} className="shrink-0 mt-0.5" />
                <p className="text-sm font-bold leading-relaxed">To share this entire class data with a pairing teacher, generate a Sync Code and email it to them. They can join using the code on their dashboard.</p>
              </div>
              <button 
                onClick={handleCopyCode}
                className={`w-full py-5 rounded-2xl font-black text-lg transition-all flex items-center justify-center space-x-3 ${
                  copied ? 'bg-emerald-500 text-white' : 'bg-amber-400 text-slate-900 shadow-xl shadow-amber-200 hover:bg-amber-500 active:translate-y-1'
                }`}
              >
                {copied ? <Check size={24} strokeWidth={3} /> : <Copy size={24} />}
                <span>{copied ? 'CODE COPIED!' : 'GENERATE SYNC CODE'}</span>
              </button>
            </div>
            <p className="text-[10px] font-black text-amber-500 uppercase tracking-widest text-center">Note: Sync codes are valid for all data in this class.</p>
          </div>
        </div>
      )}

      {/* Choice Modal for Photo */}
      {showPhotoChoice && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-[110] flex items-center justify-center p-6">
          <div className="bg-white rounded-[3rem] w-full max-w-sm p-10 shadow-2xl relative border-8 border-slate-100">
            <button onClick={() => setShowPhotoChoice(false)} className="absolute right-8 top-8 text-slate-300 hover:text-slate-600 transition-colors"><X size={32}/></button>
            <h2 className="text-2xl font-black text-slate-900 mb-8 text-center marker-font">Capture Moment</h2>
            <div className="space-y-4">
              <button 
                onClick={startCamera}
                className="w-full flex items-center space-x-6 p-6 rounded-3xl bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white transition-all font-black text-lg shadow-sm group"
              >
                <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white flex items-center justify-center group-hover:bg-white group-hover:text-blue-600 transition-colors sticker">
                  <Camera size={28} />
                </div>
                <span>TAKE PHOTO</span>
              </button>
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center space-x-6 p-6 rounded-3xl bg-slate-50 text-slate-700 hover:bg-slate-200 transition-all font-black text-lg group"
              >
                <div className="w-14 h-14 rounded-2xl bg-slate-400 text-white flex items-center justify-center group-hover:bg-slate-600 transition-colors sticker">
                  <Upload size={28} />
                </div>
                <span>FROM GALLERY</span>
              </button>
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*" 
                onChange={handlePhotoUpload} 
              />
            </div>
          </div>
        </div>
      )}

      {/* Camera Modal */}
      {showCamera && (
        <div className="fixed inset-0 bg-slate-900/95 z-[120] flex flex-col items-center justify-center p-6 backdrop-blur-xl">
          <div className="relative w-full max-w-lg aspect-[3/4] bg-black rounded-[3rem] overflow-hidden shadow-[0_0_100px_rgba(0,0,0,0.5)] border-8 border-white/10">
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              className="w-full h-full object-cover"
            />
            {/* Viewfinder Overlay */}
            <div className="absolute inset-0 pointer-events-none border-[60px] border-black/50 flex items-center justify-center">
               <div className="w-full h-full border-2 border-white/20 rounded-3xl border-dashed"></div>
            </div>
            
            <button 
              onClick={stopCamera} 
              className="absolute top-8 right-8 p-4 bg-black/60 text-white rounded-full hover:bg-black transition-all shadow-lg"
            >
              <X size={28} />
            </button>
          </div>
          
          <div className="mt-12 flex items-center space-x-12">
            <button 
              onClick={stopCamera}
              className="p-5 bg-white/10 text-white rounded-full hover:bg-white/20 transition-all border border-white/20"
            >
              <RefreshCcw size={32} />
            </button>
            <button 
              onClick={capturePhoto}
              className="w-24 h-24 bg-white rounded-full border-8 border-slate-300 flex items-center justify-center shadow-[0_0_30px_rgba(255,255,255,0.3)] active:scale-90 transition-all"
            >
              <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center text-white">
                <Camera size={40} />
              </div>
            </button>
            <button 
              onClick={capturePhoto}
              className="p-5 bg-emerald-500 text-white rounded-full hover:bg-emerald-600 transition-all shadow-xl border-4 border-emerald-400"
            >
              <Check size={32} strokeWidth={3} />
            </button>
          </div>
          <p className="mt-8 text-white/40 font-black uppercase tracking-widest text-sm">Align student within the frame</p>
        </div>
      )}

      {/* Edit Student Modal */}
      {editingStudent && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-6">
          <div className="bg-white rounded-[2.5rem] w-full max-md p-10 shadow-2xl relative border-8 border-slate-100">
            <button onClick={() => setEditingStudent(null)} className="absolute right-8 top-8 text-slate-400 hover:text-slate-600 transition-colors"><X size={32}/></button>
            <h2 className="text-3xl font-black text-slate-900 mb-8 text-center">Edit Student File</h2>
            <form onSubmit={handleUpdateStudent} className="space-y-6">
              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3 px-1">Student Name</label>
                <input
                  autoFocus
                  required
                  type="text"
                  className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-blue-500 focus:outline-none font-bold text-lg"
                  value={studentForm.name}
                  onChange={e => setStudentForm({ ...studentForm, name: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3 px-1">Enrolled Subjects</label>
                <div className="flex flex-wrap gap-2 max-h-[150px] overflow-y-auto pr-2 custom-scrollbar">
                  {data.teacher?.subjects.map(subj => (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => toggleEnrolledSubject(subj)}
                      className={`px-4 py-2.5 rounded-xl text-sm font-black transition-all border-2 ${
                        studentForm.enrolledSubjects.includes(subj)
                          ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-100'
                          : 'bg-slate-50 border-slate-100 text-slate-500 hover:border-slate-300'
                      }`}
                    >
                      {subj}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex space-x-4 pt-6">
                <button 
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="flex-1 py-4 text-slate-500 font-black text-lg hover:bg-slate-50 rounded-2xl transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 py-4 bg-blue-600 text-white font-black text-lg rounded-2xl hover:bg-blue-700 transition-all shadow-xl shadow-blue-200 border-b-4 border-blue-800"
                >
                  SAVE
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DSKP Subject Selection Modal */}
      {showSubjectModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-6">
          <div className="bg-white rounded-[2.5rem] w-full max-w-md p-10 shadow-2xl relative border-8 border-slate-100">
            <button onClick={() => setShowSubjectModal(false)} className="absolute right-8 top-8 text-slate-400 hover:text-slate-600 transition-colors"><X size={32}/></button>
            <h2 className="text-3xl font-black text-slate-900 mb-4 text-center">Import DSKP</h2>
            <p className="text-slate-400 mb-8 text-center font-medium">Select the subject for the curriculum standard document.</p>
            
            <div className="space-y-3 mb-10 max-h-[40vh] overflow-y-auto pr-2 custom-scrollbar">
              {data.teacher?.subjects.map(subj => (
                <button
                  key={subj}
                  onClick={() => setSelectedSubject(subj)}
                  className={`w-full p-5 rounded-2xl border-2 text-left transition-all ${
                    selectedSubject === subj 
                      ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-md' 
                      : 'border-slate-100 bg-slate-50 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <div className="font-black text-lg">{subj}</div>
                  {data.dskpData[subj] && <span className="text-[10px] text-emerald-600 font-black uppercase tracking-widest mt-1 block">✓ Curriculum Loaded</span>}
                </button>
              ))}
            </div>

            <div className="flex space-x-4">
              <button 
                onClick={() => setShowSubjectModal(false)}
                className="flex-1 py-4 text-slate-500 font-black text-lg hover:bg-slate-50 rounded-2xl transition-colors"
              >
                Cancel
              </button>
              <button 
                disabled={!selectedSubject || isParsingDSKP}
                onClick={() => dskpPdfRef.current?.click()}
                className="flex-1 py-4 bg-indigo-600 text-white font-black text-lg rounded-2xl hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 border-b-4 border-indigo-800 disabled:opacity-50"
              >
                {isParsingDSKP ? 'PARSING...' : 'SELECT PDF'}
              </button>
              <input 
                type="file" 
                ref={dskpPdfRef} 
                className="hidden" 
                accept=".pdf" 
                onChange={handleDSKPPdf} 
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClassDetailView;