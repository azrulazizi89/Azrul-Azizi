import React, { useState, useRef, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { AppData, SkillType, TPLevel, Student } from '../types';
import { ArrowLeft, BookOpen, Clock, Award, Filter, Plus, ChevronRight, FileImage, Edit2, X, Camera, Upload, RefreshCcw, Check, Sparkles, Star } from 'lucide-react';
import { SKILL_ICONS, TP_DESCRIPTIONS } from '../constants';

interface Props {
  data: AppData;
  onUpdateStudent?: (student: Student) => void;
}

const StudentProfileView: React.FC<Props> = ({ data, onUpdateStudent }) => {
  const { studentId } = useParams<{ studentId: string }>();
  const student = data.students.find(s => s.id === studentId);
  const classRoom = data.classes.find(c => c.id === student?.classId);
  const assessments = data.assessments.filter(a => a.studentId === studentId);

  const [activeSubject, setActiveSubject] = useState(student?.enrolledSubjects[0] || '');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPhotoChoice, setShowPhotoChoice] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  
  const [editName, setEditName] = useState(student?.name || '');
  const [editSubjects, setEditSubjects] = useState<string[]>(student?.enrolledSubjects || []);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  if (!student) return <div className="p-20 text-center">Student not found</div>;

  const currentAssessments = assessments.filter(a => a.subject === activeSubject);
  const hasSkillsData = currentAssessments.some(a => !!a.skill);

  const getLatestTP = (skill: SkillType) => {
    const skillAssessments = currentAssessments
      .filter(a => a.skill === skill)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return skillAssessments[0]?.tpLevel || '-';
  };

  const getOverallLatestTP = () => {
    const sorted = [...currentAssessments].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return sorted[0]?.tpLevel || '-';
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (onUpdateStudent) {
      onUpdateStudent({
        ...student,
        name: editName,
        enrolledSubjects: editSubjects
      });
    }
    setShowEditModal(false);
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
        if (onUpdateStudent) {
          onUpdateStudent({ ...student, photoUrl: dataUrl });
        }
        stopCamera();
      }
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && onUpdateStudent) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onUpdateStudent({
          ...student,
          photoUrl: reader.result as string
        });
      };
      reader.readAsDataURL(file);
    }
    setShowPhotoChoice(false);
  };

  const toggleEnrolledSubject = (subj: string) => {
    setEditSubjects(prev => 
      prev.includes(subj) ? prev.filter(s => s !== subj) : [...prev, subj]
    );
  };

  return (
    <div className="p-8 max-w-7xl mx-auto pb-24">
      <Link to={`/class/${student.classId}`} className="inline-flex items-center text-slate-500 hover:text-blue-600 mb-8 transition-colors font-bold group">
        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center mr-3 group-hover:bg-blue-100 transition-colors">
          <ArrowLeft size={16} />
        </div>
        Back to Class Register
      </Link>

      <div className="flex flex-col lg:flex-row gap-10">
        {/* Profile Sidebar - "Student ID Card" Style */}
        <div className="w-full lg:w-80 shrink-0">
          <div className="bg-white rounded-[2rem] p-1 border-4 border-slate-100 shadow-xl relative overflow-hidden">
            {/* Top decorative bar */}
            <div className="h-4 bg-blue-600 w-full mb-8"></div>
            
            <div className="px-8 pb-10 text-center">
              {/* Student Avatar with Photo Action */}
              <div 
                className="w-32 h-32 rounded-[2rem] bg-blue-50 text-blue-600 flex items-center justify-center font-black text-4xl mx-auto mb-6 relative group cursor-pointer overflow-hidden border-4 border-white shadow-xl rotate-3 transition-transform hover:rotate-0"
                onClick={() => setShowPhotoChoice(true)}
              >
                {student.photoUrl ? (
                  <img src={student.photoUrl} alt={student.name} className="w-full h-full object-cover" />
                ) : (
                  student.name.charAt(0)
                )}
                <div className="absolute inset-0 bg-blue-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white">
                  <Camera size={28} />
                  <span className="text-[10px] font-black mt-1 uppercase tracking-widest">Update Photo</span>
                </div>
              </div>
              
              <h1 className="text-3xl font-black text-slate-900 mb-1 leading-tight">{student.name}</h1>
              <p className="text-slate-400 font-bold text-sm mb-8 uppercase tracking-widest flex items-center justify-center">
                <Star className="text-amber-400 mr-2 fill-amber-400" size={14} />
                Student File
              </p>
              
              <div className="bg-slate-50 rounded-2xl p-4 mb-8 text-left border border-slate-100">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[10px] font-black text-slate-400 uppercase">Classroom</span>
                  <span className="text-sm font-bold text-slate-700">{classRoom?.name}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-black text-slate-400 uppercase">Session</span>
                  <span className="text-sm font-bold text-slate-700 font-numeric">{classRoom?.academicYear}</span>
                </div>
              </div>

              <div className="flex flex-col space-y-3">
                <Link 
                  to={`/student/${student.id}/assess`} 
                  className="w-full py-5 bg-emerald-500 text-white font-black rounded-2xl hover:bg-emerald-600 transition-all shadow-xl shadow-emerald-100 flex items-center justify-center space-x-3 border-b-4 border-emerald-700 active:translate-y-1 active:border-b-0"
                >
                  <Plus size={24} strokeWidth={3} />
                  <span>NEW RECORD</span>
                </Link>
                <button 
                  onClick={() => setShowEditModal(true)}
                  className="w-full py-4 bg-slate-50 text-slate-600 font-black rounded-2xl hover:bg-slate-100 transition-all flex items-center justify-center space-x-2 border-2 border-slate-100"
                >
                  <Edit2 size={20} />
                  <span>EDIT FILE</span>
                </button>
              </div>
            </div>
            
            {/* Visual bottom tape */}
            <div className="h-8 bg-amber-400 w-full mt-2 opacity-50 rotate-3 translate-y-4"></div>
          </div>
        </div>

        {/* Content Area - "Record Book" Style */}
        <div className="flex-1">
          {/* Subject Tabs - Styled as colorful Post-it notes */}
          <div className="flex space-x-3 mb-12 overflow-x-auto pb-4 scrollbar-hide items-end">
            {student.enrolledSubjects.map((subj, idx) => {
              const tabColors = [
                'bg-blue-500 hover:bg-blue-600',
                'bg-rose-500 hover:bg-rose-600',
                'bg-amber-500 hover:bg-amber-600',
                'bg-indigo-500 hover:bg-indigo-600',
                'bg-emerald-500 hover:bg-emerald-600'
              ];
              const isActive = activeSubject === subj;
              return (
                <button
                  key={subj}
                  onClick={() => setActiveSubject(subj)}
                  className={`px-8 py-4 rounded-t-3xl font-black text-lg whitespace-nowrap transition-all border-b-0 ${
                    isActive 
                      ? `${tabColors[idx % tabColors.length]} text-white shadow-[0_-8px_15px_-3px_rgba(0,0,0,0.1)] -translate-y-2 scale-110 z-10` 
                      : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                  }`}
                >
                  {subj}
                </button>
              )}
            )}
          </div>

          <div className="bg-white rounded-[3rem] p-10 shadow-2xl border-2 border-slate-100 min-h-[600px] relative">
            {/* Decorative spiral effect */}
            <div className="absolute -left-3 top-10 bottom-10 flex flex-col justify-between pointer-events-none">
              {[...Array(12)].map((_, i) => (
                <div key={i} className="w-8 h-8 rounded-full bg-slate-200 border-4 border-slate-50 shadow-inner"></div>
              ))}
            </div>

            {/* Mastery Grid */}
            <div className="mb-12">
              <h2 className="text-2xl font-black text-slate-900 mb-8 flex items-center marker-font">
                <Award className="text-amber-500 mr-3" size={32} />
                Progress Report Summary
              </h2>
              
              {hasSkillsData ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  {Object.values(SkillType).map(skill => {
                    const latestTP = getLatestTP(skill);
                    return (
                      <div key={skill} className="bg-slate-50 p-6 rounded-[2rem] border-2 border-slate-100 text-center transition-transform hover:scale-105 group">
                        <div className="w-14 h-14 bg-white text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm group-hover:rotate-6 transition-transform">
                          {SKILL_ICONS[skill]}
                        </div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{skill}</p>
                        <p className={`text-5xl font-extrabold font-numeric ${latestTP === '-' ? 'text-slate-200' : 'text-blue-600'}`}>
                          {latestTP}
                        </p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="bg-blue-600 rounded-[2.5rem] p-10 text-white shadow-xl shadow-blue-100 flex flex-col md:flex-row items-center justify-between gap-8 relative overflow-hidden">
                  <Sparkles className="absolute -top-4 -left-4 text-white/10 w-32 h-32" />
                  <div className="relative z-10">
                    <h3 className="text-lg font-black uppercase tracking-widest mb-2 text-blue-100">Current Proficiency</h3>
                    <p className="text-blue-50 opacity-80 font-medium">Tracking overall success in {activeSubject}.</p>
                  </div>
                  <div className="text-center bg-white/20 backdrop-blur-md px-12 py-6 rounded-3xl border border-white/30 relative z-10 sticker">
                    <p className="text-7xl font-extrabold font-numeric">{getOverallLatestTP()}</p>
                    <p className="text-xs font-black uppercase tracking-widest mt-2">Level Mastery</p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between mb-8 border-b-2 border-dashed border-slate-100 pb-6">
              <h2 className="text-2xl font-black text-slate-800 marker-font">Observation Logs</h2>
              <button className="bg-slate-50 p-3 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-all flex items-center space-x-2 font-bold text-sm">
                <Filter size={18} />
                <span>Filter Records</span>
              </button>
            </div>

            {currentAssessments.length === 0 ? (
              <div className="bg-slate-50/50 border-4 border-dashed border-slate-100 rounded-[3rem] py-32 text-center">
                <div className="bg-white w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
                  <Clock className="text-slate-200" size={40} />
                </div>
                <p className="text-slate-400 font-black text-xl">No logs filed for this subject.</p>
                <p className="text-slate-300 font-medium mt-1">Start by clicking "New Record" on the sidebar.</p>
              </div>
            ) : (
              <div className="space-y-6">
                {currentAssessments.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(ass => (
                  <div key={ass.id} className="bg-white rounded-[2rem] p-8 border-2 border-slate-50 shadow-sm hover:shadow-xl transition-all flex flex-col md:flex-row md:items-center justify-between gap-6 relative group overflow-hidden">
                    <div className="absolute left-0 top-0 bottom-0 w-2 bg-blue-500 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                    
                    <div className="flex-1 flex items-start space-x-6">
                      <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 shadow-inner group-hover:rotate-3 transition-transform">
                        {ass.skill ? SKILL_ICONS[ass.skill] : <Sparkles size={28} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-3 mb-2">
                          <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1 bg-slate-900 text-white rounded-full">{ass.timeline}</span>
                          <span className="text-slate-300">•</span>
                          <span className="text-xs font-black text-slate-500 font-numeric">{new Date(ass.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                          {ass.skill && (
                            <span className="text-[10px] bg-amber-100 px-3 py-1 rounded-full font-black text-amber-700 uppercase">{ass.skill}</span>
                          )}
                        </div>
                        <h4 className="text-xl font-black text-slate-800 mb-1 group-hover:text-blue-600 transition-colors">{ass.standardPembelajaran}</h4>
                        <p className="text-sm text-slate-400 font-bold italic line-clamp-1">{ass.standardKandungan}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between md:justify-end gap-10 border-t md:border-t-0 pt-6 md:pt-0">
                      {ass.evidenceUrl && (
                        <div className="flex items-center space-x-2 text-emerald-600 bg-emerald-50 px-4 py-2 rounded-2xl border border-emerald-100 sticker">
                          <FileImage size={18} />
                          <span className="text-xs font-black uppercase">Evidence Attached</span>
                        </div>
                      )}
                      <div className="flex items-center space-x-6">
                        <div className="text-right">
                          <div className="text-6xl font-extrabold text-blue-600 drop-shadow-sm font-numeric">{ass.tpLevel}</div>
                          <div className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Mastery Level</div>
                        </div>
                        <ChevronRight className="text-slate-200 group-hover:text-blue-400 group-hover:translate-x-2 transition-all" size={32} strokeWidth={3} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Choice Modal for Photo */}
      {showPhotoChoice && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-[110] flex items-center justify-center p-6">
          <div className="bg-white rounded-[3rem] w-full max-sm p-10 shadow-2xl relative border-8 border-slate-100">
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
                <span>SELECT FILE</span>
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
          <p className="mt-8 text-white/40 font-black uppercase tracking-widest text-sm">Align subject within the frame</p>
        </div>
      )}

      {/* Edit Profile Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-[100] flex items-center justify-center p-6">
          <div className="bg-white rounded-[2.5rem] w-full max-w-md p-10 shadow-2xl relative border-8 border-slate-100">
            <button onClick={() => setShowEditModal(false)} className="absolute right-8 top-8 text-slate-300 hover:text-slate-600 transition-colors"><X size={32}/></button>
            <h2 className="text-3xl font-black text-slate-900 mb-8 text-center marker-font">Update Student File</h2>
            <form onSubmit={handleUpdate} className="space-y-6">
              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3 px-1">Full Name</label>
                <input
                  autoFocus
                  required
                  type="text"
                  className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-blue-500 focus:outline-none font-bold text-lg"
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3 px-1">Assigned Subjects</label>
                <div className="flex flex-wrap gap-2 max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
                  {data.teacher?.subjects.map(subj => (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => toggleEnrolledSubject(subj)}
                      className={`px-4 py-2.5 rounded-xl text-sm font-black transition-all border-2 ${
                        editSubjects.includes(subj)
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
                  onClick={() => setShowEditModal(false)}
                  className="flex-1 py-4 text-slate-500 font-black text-lg hover:bg-slate-50 rounded-2xl transition-colors"
                >
                  Discard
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
    </div>
  );
};

export default StudentProfileView;