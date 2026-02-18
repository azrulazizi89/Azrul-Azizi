
import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { AppData, SkillType, TPLevel, Timeline, Assessment, DSKPTopic, generateId } from '../types';
import { ArrowLeft, Check, Camera, Video, Calendar, BookOpen, AlertCircle, ToggleLeft, ToggleRight, X, Upload, RefreshCcw, Trash2 } from 'lucide-react';
import { TP_DESCRIPTIONS, SKILL_ICONS } from '../constants';
import { playSuccessSound } from '../services/audioService';

interface Props {
  data: AppData;
  onSave: (assessment: Assessment) => void;
}

const AssessmentFormView: React.FC<Props> = ({ data, onSave }) => {
  const { studentId } = useParams<{ studentId: string }>();
  const navigate = useNavigate();
  const student = data.students.find(s => s.id === studentId);

  const [useSkills, setUseSkills] = useState(true);
  const [evidence, setEvidence] = useState<{ url: string, type: 'image' | 'video' } | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [showPhotoChoice, setShowPhotoChoice] = useState(false);
  
  const [formData, setFormData] = useState({
    subject: student?.enrolledSubjects[0] || '',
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
    if (formData.subject && data.dskpData[formData.subject]) {
      setAvailableTopics(data.dskpData[formData.subject]);
    } else {
      setAvailableTopics([]);
    }
  }, [formData.subject, data.dskpData]);

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId) return;
    
    const submissionData = {
      ...formData,
      skill: useSkills ? formData.skill : undefined,
      evidenceUrl: evidence?.url,
      evidenceType: evidence?.type
    };

    onSave({
      id: generateId(),
      studentId,
      ...submissionData
    } as Assessment);
    
    // Play the success chime
    playSuccessSound();
    
    navigate(`/student/${studentId}`);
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
      console.error("Error accessing camera:", err);
      alert("Could not access camera. Please ensure you have granted permission.");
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
        const dataUrl = canvas.toDataURL('image/jpeg');
        setEvidence({ url: dataUrl, type: 'image' });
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

  if (!student) return <div className="p-20 text-center">Student not found</div>;

  return (
    <div className="p-8 max-w-4xl mx-auto pb-24">
      <Link to={`/student/${student.id}`} className="inline-flex items-center text-slate-500 hover:text-blue-600 mb-6 transition-colors font-bold group">
        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center mr-3 group-hover:bg-blue-100 transition-colors">
          <ArrowLeft size={16} />
        </div>
        Back to Student Profile
      </Link>

      <div className="bg-white rounded-[3rem] shadow-2xl shadow-slate-200 border-4 border-slate-50 overflow-hidden">
        <div className="bg-blue-600 p-8 text-white">
          <h1 className="text-3xl font-black">Record Progress</h1>
          <p className="opacity-80 mt-1 font-bold italic">Adding a new entry for <span className="underline decoration-wavy decoration-white/30">{student.name}</span></p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-6">
              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3 px-1">Assessment Date</label>
                <div className="relative">
                  <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                  <input
                    required
                    type="date"
                    className="w-full pl-12 pr-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-blue-500 focus:outline-none font-bold"
                    value={formData.date}
                    onChange={e => setFormData({ ...formData, date: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3 px-1">Subject</label>
                <select
                  className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-blue-500 focus:outline-none appearance-none font-bold"
                  value={formData.subject}
                  onChange={e => setFormData({ ...formData, subject: e.target.value, standardKandungan: '', standardPembelajaran: '' })}
                >
                  {student.enrolledSubjects.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              <div className="p-4 bg-slate-50 rounded-[2rem] border-2 border-slate-100">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <BookOpen size={18} className="text-blue-600" />
                    <span className="text-sm font-black text-slate-700 uppercase tracking-tight">Skill Mode</span>
                  </div>
                  <button 
                    type="button"
                    onClick={() => setUseSkills(!useSkills)}
                    className="text-blue-600 transition-colors"
                  >
                    {useSkills ? <ToggleRight size={36} /> : <ToggleLeft size={36} className="text-slate-300" />}
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 font-medium leading-tight italic">
                  Enable for language subjects (Reading, Writing, etc.)
                </p>
              </div>

              {useSkills && (
                <div>
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3 px-1">Select Skill</label>
                  <div className="grid grid-cols-2 gap-3">
                    {Object.values(SkillType).map(skill => (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => setFormData({ ...formData, skill })}
                        className={`flex items-center space-x-3 p-3 rounded-2xl border-2 transition-all ${
                          formData.skill === skill 
                            ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-md' 
                            : 'border-slate-50 bg-slate-50 text-slate-500 hover:border-slate-200'
                        }`}
                      >
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${formData.skill === skill ? 'bg-blue-600 text-white' : 'bg-white text-slate-300'}`}>
                          {SKILL_ICONS[skill]}
                        </div>
                        <span className="font-black text-xs uppercase tracking-wider">{skill}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3 px-1">Assessment Cycle</label>
                <div className="flex space-x-2">
                  {Object.values(Timeline).map(t => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setFormData({ ...formData, timeline: t })}
                      className={`flex-1 py-3 rounded-2xl border-2 text-xs font-black transition-all ${
                        formData.timeline === t 
                          ? 'border-slate-900 bg-slate-900 text-white shadow-lg' 
                          : 'border-slate-50 bg-slate-50 text-slate-500 hover:border-slate-200'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3 px-1">DSKP Standards</label>
                {availableTopics.length > 0 ? (
                  <select
                    className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-blue-500 focus:outline-none font-bold text-sm"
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
                    <option value="">Select from learning standards</option>
                    {availableTopics.map((t, idx) => (
                      <option key={idx} value={t.standardPembelajaran}>
                        {t.standardPembelajaran.length > 80 ? t.standardPembelajaran.substring(0, 80) + '...' : t.standardPembelajaran}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="space-y-3">
                    <input
                      required
                      placeholder="Content Standard (SK)"
                      className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-blue-500 focus:outline-none font-bold"
                      value={formData.standardKandungan}
                      onChange={e => setFormData({ ...formData, standardKandungan: e.target.value })}
                    />
                    <input
                      required
                      placeholder="Learning Standard (SP)"
                      className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-blue-500 focus:outline-none font-bold"
                      value={formData.standardPembelajaran}
                      onChange={e => setFormData({ ...formData, standardPembelajaran: e.target.value })}
                    />
                    <p className="text-[10px] text-amber-600 font-bold flex items-center bg-amber-50 p-2 rounded-xl border border-amber-100">
                      <AlertCircle size={14} className="mr-2" />
                      Tip: Upload DSKP in Class view to auto-populate.
                    </p>
                  </div>
                )}
                
                {formData.standardKandungan && (
                  <div className="mt-3 bg-blue-50 p-4 rounded-2xl border-2 border-blue-100 shadow-inner">
                    <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-1">Active Focus (SK)</p>
                    <p className="text-xs text-blue-800 font-black leading-tight">{formData.standardKandungan}</p>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3 px-1">Mastery Level (TP)</label>
                <div className="grid grid-cols-3 gap-3">
                  {Object.values(TPLevel).map(tp => (
                    <button
                      key={tp}
                      type="button"
                      onClick={() => setFormData({ ...formData, tpLevel: tp })}
                      className={`py-4 rounded-2xl border-2 transition-all flex flex-col items-center justify-center ${
                        formData.tpLevel === tp 
                          ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-lg scale-105' 
                          : 'border-slate-50 bg-slate-50 text-slate-500 hover:border-slate-200'
                      }`}
                    >
                      <span className="text-xl font-black">{tp}</span>
                    </button>
                  ))}
                </div>
                <div className="mt-3 bg-slate-50 p-4 rounded-2xl border-2 border-slate-100 min-h-[70px] flex items-center">
                   <p className="text-[11px] text-slate-600 leading-relaxed font-bold italic">
                    <span className="text-blue-600 mr-2">{formData.tpLevel}:</span>
                    {TP_DESCRIPTIONS[formData.tpLevel]}
                   </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3 px-1">Evidence Portfolio</label>
                {evidence ? (
                  <div className="relative group">
                    <div className="w-full h-40 rounded-[2rem] overflow-hidden border-4 border-white shadow-xl rotate-1 group-hover:rotate-0 transition-transform">
                      {evidence.type === 'image' ? (
                        <img src={evidence.url} className="w-full h-full object-cover" alt="Evidence Preview" />
                      ) : (
                        <video src={evidence.url} className="w-full h-full object-cover" />
                      )}
                    </div>
                    <button 
                      type="button"
                      onClick={() => setEvidence(null)}
                      className="absolute -top-3 -right-3 w-10 h-10 bg-red-500 text-white rounded-full flex items-center justify-center shadow-lg hover:bg-red-600 transition-colors z-10"
                    >
                      <Trash2 size={20} />
                    </button>
                  </div>
                ) : (
                  <div className="flex space-x-3">
                    <button 
                      type="button" 
                      onClick={() => setShowPhotoChoice(true)}
                      className="flex-1 flex flex-col items-center justify-center p-6 bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2rem] hover:bg-slate-100 hover:border-blue-300 transition-all group"
                    >
                      <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center shadow-sm group-hover:scale-110 group-hover:rotate-3 transition-transform">
                        <Camera className="text-slate-400 group-hover:text-blue-500" size={24} />
                      </div>
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-3">CAPTURE EVIDENCE</span>
                    </button>
                    <button 
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex-1 flex flex-col items-center justify-center p-6 bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2rem] hover:bg-slate-100 hover:border-blue-300 transition-all group"
                    >
                      <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center shadow-sm group-hover:scale-110 group-hover:-rotate-3 transition-transform">
                        <Upload className="text-slate-400 group-hover:text-blue-500" size={24} />
                      </div>
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-3">FROM GALLERY</span>
                    </button>
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      className="hidden" 
                      accept="image/*" 
                      onChange={handlePhotoUpload} 
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="pt-8 border-t-2 border-dashed border-slate-100 flex justify-end space-x-4">
            <button 
              type="button" 
              onClick={() => navigate(-1)}
              className="px-10 py-4 text-slate-500 font-black bg-slate-100 hover:bg-slate-200 rounded-2xl transition-all"
            >
              DISCARD
            </button>
            <button 
              type="submit"
              className="px-14 py-4 bg-blue-600 text-white font-black rounded-2xl hover:bg-blue-700 transition-all shadow-xl shadow-blue-100 border-b-4 border-blue-800 flex items-center active:translate-y-1 active:border-b-0"
            >
              <Check className="mr-3" size={24} strokeWidth={4} />
              SAVE ENTRY
            </button>
          </div>
        </form>
      </div>

      {showPhotoChoice && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-[110] flex items-center justify-center p-6">
          <div className="bg-white rounded-[3rem] w-full max-sm p-10 shadow-2xl relative border-8 border-slate-100">
            <button onClick={() => setShowPhotoChoice(false)} className="absolute right-8 top-8 text-slate-300 hover:text-slate-600 transition-colors"><X size={32}/></button>
            <h2 className="text-2xl font-black text-slate-900 mb-8 text-center">Capture Moment</h2>
            <div className="space-y-4">
              <button 
                type="button"
                onClick={startCamera}
                className="w-full flex items-center space-x-6 p-6 rounded-3xl bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white transition-all font-black text-lg shadow-sm group"
              >
                <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white flex items-center justify-center group-hover:bg-white group-hover:text-blue-600 transition-colors sticker">
                  <Camera size={28} />
                </div>
                <span>TAKE PHOTO</span>
              </button>
              <button 
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center space-x-6 p-6 rounded-3xl bg-slate-400 text-white flex items-center justify-center font-black text-lg group"
              >
                <div className="w-14 h-14 rounded-2xl bg-slate-500 text-white flex items-center justify-center group-hover:bg-slate-600 transition-colors sticker">
                  <Upload size={28} />
                </div>
                <span>SELECT FILE</span>
              </button>
            </div>
          </div>
        </div>
      )}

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
          <p className="mt-8 text-white/40 font-black uppercase tracking-widest text-sm">Align subject within the frame</p>
        </div>
      )}
    </div>
  );
};

export default AssessmentFormView;
