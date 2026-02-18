import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { AppData, SkillType, TPLevel, Timeline, Assessment, DSKPTopic, generateId } from '../types';
import { 
  ArrowLeft, 
  Check, 
  Camera, 
  Calendar, 
  BookOpen, 
  ToggleLeft, 
  ToggleRight, 
  Users, 
  ClipboardCheck, 
  Upload, 
  X, 
  RefreshCcw, 
  UserCheck,
  Loader2,
  AlertTriangle
} from 'lucide-react';
import { SKILL_ICONS, TP_DESCRIPTIONS } from '../constants';
import { playSuccessSound } from '../services/audioService';

interface Props {
  data: AppData;
  onSaveBulk: (assessments: Assessment[]) => void;
}

const BulkAssessmentFormView: React.FC<Props> = ({ data, onSaveBulk }) => {
  const { classId } = useParams<{ classId: string }>();
  const navigate = useNavigate();
  
  const classRoom = data.classes?.find(c => c.id === classId);
  const classStudents = (data.students || []).filter(s => s.classId === classId);

  const [useSkills, setUseSkills] = useState(true);
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<string>>(new Set());
  const [isInitialized, setIsInitialized] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [evidence, setEvidence] = useState<{ url: string, type: 'image' | 'video' } | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [showPhotoChoice, setShowPhotoChoice] = useState(false);
  
  const [formData, setFormData] = useState({
    subject: data.teacher?.subjects[0] || '',
    skill: SkillType.Reading as SkillType | undefined,
    timeline: Timeline.Daily,
    standardKandungan: '',
    standardPembelajaran: '',
    date: new Date().toISOString().split('T')[0],
    tpLevel: TPLevel.TP3,
    note: ''
  });

  const [availableTopics, setAvailableTopics] = useState<DSKPTopic[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (classStudents.length > 0 && !isInitialized) {
      setSelectedStudentIds(new Set(classStudents.map(s => s.id)));
      setIsInitialized(true);
    }
  }, [classStudents, isInitialized]);

  useEffect(() => {
    if (formData.subject && data.dskpData && data.dskpData[formData.subject]) {
      setAvailableTopics(data.dskpData[formData.subject]);
    } else {
      setAvailableTopics([]);
    }
  }, [formData.subject, data.dskpData]);

  const toggleStudent = (id: string) => {
    setSelectedStudentIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (selectedStudentIds.size === classStudents.length) {
      setSelectedStudentIds(new Set());
    } else {
      setSelectedStudentIds(new Set(classStudents.map(s => s.id)));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Prevent double submission
    if (isSubmitting) return;

    // Explicit Validations
    if (!classId) {
      alert("Error: Class ID missing.");
      return;
    }
    if (selectedStudentIds.size === 0) {
      alert("Please select at least one student from the roster.");
      return;
    }
    if (!formData.subject) {
      alert("Please select a subject first.");
      return;
    }
    if (!formData.standardKandungan || !formData.standardPembelajaran) {
      alert("Please enter or select a curriculum standard (SK/SP).");
      return;
    }

    const confirmSave = confirm(`Apply this Mastery Level to ${selectedStudentIds.size} students?`);
    if (!confirmSave) return;
    
    setIsSubmitting(true);

    try {
      const studentIdsArray: string[] = Array.from(selectedStudentIds);
      const newAssessments: Assessment[] = studentIdsArray.map((sid: string) => ({
        id: generateId(),
        studentId: sid,
        subject: formData.subject,
        skill: useSkills ? formData.skill : undefined,
        timeline: formData.timeline,
        standardKandungan: formData.standardKandungan,
        standardPembelajaran: formData.standardPembelajaran,
        date: formData.date,
        tpLevel: formData.tpLevel,
        note: formData.note,
        evidenceUrl: evidence?.url || undefined,
        evidenceType: evidence?.type || undefined
      }));

      // Execute Save
      onSaveBulk(newAssessments);
      
      // Immediate Feedback
      playSuccessSound();
      
      // Navigate back to class view
      navigate(`/class/${classId}`);
    } catch (err) {
      console.error("Critical Bulk Save Error:", err);
      alert("An unexpected error occurred while saving. Check console for details.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        setShowCamera(true);
        setShowPhotoChoice(false);
      }
    } catch (err) {
      alert("Camera access failed. Check browser permissions.");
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
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0);
        setEvidence({ url: canvas.toDataURL('image/jpeg'), type: 'image' });
        stopCamera();
      }
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEvidence({ url: reader.result as string, type: 'image' });
      };
      reader.readAsDataURL(file);
    }
    setShowPhotoChoice(false);
  };

  if (!classRoom) return <div className="p-20 text-center font-black">Classroom not found.</div>;

  const allSelected = selectedStudentIds.size === classStudents.length && classStudents.length > 0;

  return (
    <div className="p-8 max-w-6xl mx-auto pb-24">
      <Link to={`/class/${classRoom.id}`} className="inline-flex items-center text-slate-500 hover:text-blue-600 mb-6 transition-colors font-bold group">
        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center mr-3 group-hover:bg-blue-100 transition-colors">
          <ArrowLeft size={16} />
        </div>
        Back to {classRoom.name}
      </Link>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white rounded-[3rem] shadow-2xl shadow-slate-200 border-4 border-slate-50 overflow-hidden">
            <div className="bg-emerald-600 p-10 text-white">
              <div className="flex items-center space-x-4 mb-2">
                <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center">
                  <ClipboardCheck size={28} />
                </div>
                <h1 className="text-3xl font-black">Bulk Group Assessment</h1>
              </div>
              <p className="opacity-90 font-bold italic">Assign Mastery Levels to multiple students at once.</p>
            </div>

            <div className="p-10 space-y-10">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 px-1">Assessment Date</label>
                    <input
                      required
                      type="date"
                      className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-blue-500 focus:outline-none font-bold font-numeric"
                      value={formData.date}
                      onChange={e => setFormData({ ...formData, date: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 px-1">Subject</label>
                    <select
                      required
                      className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-blue-500 focus:outline-none font-bold"
                      value={formData.subject}
                      onChange={e => setFormData({ ...formData, subject: e.target.value, standardKandungan: '', standardPembelajaran: '' })}
                    >
                      <option value="">-- Choose Subject --</option>
                      {data.teacher?.subjects.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border-2 border-slate-100">
                    <div className="flex items-center space-x-2">
                      <BookOpen size={18} className="text-blue-600" />
                      <span className="text-xs font-black text-slate-700 uppercase">Skill Mode</span>
                    </div>
                    <button type="button" onClick={() => setUseSkills(!useSkills)} className="text-blue-600">
                      {useSkills ? <ToggleRight size={32} /> : <ToggleLeft size={32} className="text-slate-300" />}
                    </button>
                  </div>
                  {useSkills && (
                    <div className="grid grid-cols-2 gap-2">
                      {Object.values(SkillType).map(skill => (
                        <button
                          key={skill}
                          type="button"
                          onClick={() => setFormData({ ...formData, skill })}
                          className={`flex items-center space-x-2 p-3 rounded-xl border-2 transition-all ${
                            formData.skill === skill ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-50 bg-slate-50 text-slate-400'
                          }`}
                        >
                          {SKILL_ICONS[skill]}
                          <span className="font-black text-[10px] uppercase">{skill}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-6">
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 px-1">Curriculum Standards (SK/SP)</label>
                    {availableTopics.length > 0 ? (
                      <select
                        required
                        className="w-full px-4 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-blue-500 focus:outline-none font-bold text-xs"
                        value={formData.standardPembelajaran}
                        onChange={e => {
                          const selected = availableTopics.find(t => t.standardPembelajaran === e.target.value);
                          if (selected) {
                            setFormData({ 
                              ...formData, 
                              standardKandungan: selected.standardKandungan, 
                              standardPembelajaran: selected.standardPembelajaran 
                            });
                          }
                        }}
                      >
                        <option value="">-- Select from DSKP List --</option>
                        {availableTopics.map((t, idx) => (
                          <option key={idx} value={t.standardPembelajaran}>
                            {t.standardPembelajaran.length > 60 ? t.standardPembelajaran.substring(0, 60) + '...' : t.standardPembelajaran}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <div className="space-y-3">
                        <input required placeholder="Content Standard (e.g. 1.1 Reading)" className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-blue-500" value={formData.standardKandungan} onChange={e => setFormData({ ...formData, standardKandungan: e.target.value })} />
                        <input required placeholder="Learning Standard (e.g. 1.1.2 Read phrases)" className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-blue-500" value={formData.standardPembelajaran} onChange={e => setFormData({ ...formData, standardPembelajaran: e.target.value })} />
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 px-1">Mastery Level (TP)</label>
                    <div className="grid grid-cols-3 gap-2">
                      {Object.values(TPLevel).map(tp => (
                        <button
                          key={tp}
                          type="button"
                          onClick={() => setFormData({ ...formData, tpLevel: tp })}
                          className={`py-3 rounded-xl border-2 transition-all font-black font-numeric ${
                            formData.tpLevel === tp ? 'border-emerald-600 bg-emerald-50 text-emerald-700 shadow-md' : 'border-slate-50 bg-slate-50 text-slate-300'
                          }`}
                        >
                          {tp}
                        </button>
                      ))}
                    </div>
                    <div className="mt-2 text-[10px] text-slate-400 font-bold italic px-1">
                      {TP_DESCRIPTIONS[formData.tpLevel]}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 px-1">Evidence Photo (Optional)</label>
                    {evidence ? (
                      <div className="relative h-28 rounded-2xl overflow-hidden border-4 border-white shadow-md">
                        <img src={evidence.url} className="w-full h-full object-cover" alt="Evidence" />
                        <button type="button" onClick={() => setEvidence(null)} className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full shadow-lg"><X size={14}/></button>
                      </div>
                    ) : (
                      <div className="flex space-x-2">
                        <button type="button" onClick={() => setShowPhotoChoice(true)} className="flex-1 p-4 bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center text-slate-400 hover:border-emerald-500 hover:text-emerald-500 transition-colors group">
                          <Camera size={20} className="group-hover:scale-110 transition-transform" />
                          <span className="text-[8px] font-black mt-1 uppercase">CAMERA</span>
                        </button>
                        <button type="button" onClick={() => fileInputRef.current?.click()} className="flex-1 p-4 bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center text-slate-400 hover:border-emerald-500 hover:text-emerald-500 transition-colors group">
                          <Upload size={20} className="group-hover:scale-110 transition-transform" />
                          <span className="text-[8px] font-black mt-1 uppercase">GALLERY</span>
                        </button>
                        <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handlePhotoUpload} />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-8">
          <div className="bg-white rounded-[3rem] p-8 border-2 border-slate-100 shadow-xl min-h-[500px] flex flex-col">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-black text-slate-800 flex items-center">
                <Users className="mr-2 text-blue-600" size={24} />
                Student Roster
              </h3>
              <button type="button" onClick={toggleAll} className="text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full border-2 border-blue-600 text-blue-600 hover:bg-blue-600 hover:text-white transition-colors">
                {allSelected ? 'Unselect All' : 'Select All'}
              </button>
            </div>
            
            <div className="flex-1 space-y-2 overflow-y-auto max-h-[450px] pr-2 custom-scrollbar">
              {classStudents.map(student => (
                <button
                  key={student.id}
                  type="button"
                  onClick={() => toggleStudent(student.id)}
                  className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all border-2 ${
                    selectedStudentIds.has(student.id) ? 'bg-blue-50 border-blue-600 shadow-sm' : 'bg-slate-50 border-transparent opacity-60'
                  }`}
                >
                  <div className="flex items-center space-x-3 text-left">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm sticker ${selectedStudentIds.has(student.id) ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-500'}`}>
                      {student.photoUrl ? <img src={student.photoUrl} className="w-full h-full object-cover rounded-xl" /> : student.name.charAt(0)}
                    </div>
                    <span className={`text-sm font-bold truncate ${selectedStudentIds.has(student.id) ? 'text-slate-900' : 'text-slate-400'}`}>
                      {student.name}
                    </span>
                  </div>
                  {selectedStudentIds.has(student.id) && <UserCheck className="text-blue-600" size={20} />}
                </button>
              ))}
            </div>

            <div className="mt-8 pt-6 border-t border-slate-100">
              <div className="text-center mb-6">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Applying To</p>
                <p className="text-4xl font-black text-emerald-600 font-numeric">{selectedStudentIds.size}</p>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Selected Students</p>
              </div>
              <button 
                type="submit"
                disabled={selectedStudentIds.size === 0 || isSubmitting}
                className="w-full py-5 bg-emerald-600 text-white font-black rounded-2xl hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-100 disabled:opacity-50 border-b-8 border-emerald-800 active:translate-y-1 active:border-b-4 flex items-center justify-center space-x-3"
              >
                {isSubmitting ? <Loader2 className="animate-spin" /> : <ClipboardCheck size={24} />}
                <span>{isSubmitting ? 'SAVING RECORDS...' : 'CONFIRM & APPLY'}</span>
              </button>
            </div>
          </div>
        </div>
      </form>

      {showPhotoChoice && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-[110] flex items-center justify-center p-6">
          <div className="bg-white rounded-[3rem] w-full max-sm p-10 shadow-2xl relative border-8 border-slate-100">
            <button onClick={() => setShowPhotoChoice(false)} className="absolute right-8 top-8 text-slate-300 hover:text-slate-600 transition-colors"><X size={32}/></button>
            <h2 className="text-2xl font-black text-slate-900 mb-8 text-center marker-font">Capture Evidence</h2>
            <div className="space-y-4">
              <button type="button" onClick={startCamera} className="w-full flex items-center space-x-6 p-6 rounded-3xl bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white transition-all font-black text-lg group">
                <Camera size={28} className="group-hover:rotate-12 transition-transform" />
                <span>USE CAMERA</span>
              </button>
              <button type="button" onClick={() => fileInputRef.current?.click()} className="w-full flex items-center space-x-6 p-6 rounded-3xl bg-slate-50 text-slate-700 hover:bg-slate-200 transition-all font-black text-lg group">
                <Upload size={28} className="group-hover:-translate-y-1 transition-transform" />
                <span>SELECT FROM GALLERY</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {showCamera && (
        <div className="fixed inset-0 bg-slate-900/95 z-[120] flex flex-col items-center justify-center p-6 backdrop-blur-xl">
          <div className="relative w-full max-w-lg aspect-[3/4] bg-black rounded-[3rem] overflow-hidden shadow-2xl border-8 border-white/10">
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              className="w-full h-full object-cover"
            />
            <button 
              onClick={stopCamera} 
              className="absolute top-8 right-8 p-4 bg-black/60 text-white rounded-full hover:bg-black transition-all"
            >
              <X size={28} />
            </button>
          </div>
          <div className="mt-12 flex items-center space-x-12">
            <button type="button" onClick={stopCamera} className="p-5 bg-white/10 text-white rounded-full border border-white/20"><RefreshCcw size={32} /></button>
            <button type="button" onClick={capturePhoto} className="w-24 h-24 bg-white rounded-full border-8 border-slate-300 flex items-center justify-center shadow-xl active:scale-90 transition-all">
              <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center text-white"><Camera size={40} /></div>
            </button>
            <button type="button" onClick={capturePhoto} className="p-5 bg-emerald-500 text-white rounded-full border-4 border-emerald-400"><Check size={32} strokeWidth={3} /></button>
          </div>
        </div>
      )}
    </div>
  );
};

export default BulkAssessmentFormView;