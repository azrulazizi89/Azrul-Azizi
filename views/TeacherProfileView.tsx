
import React, { useState, useEffect, useRef } from 'react';
import { TeacherProfile, generateId } from '../types';
import { User, Mail, School, Book, Camera, ArrowLeft, X, Upload, RefreshCcw, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface Props {
  onSave: (teacher: TeacherProfile) => void;
  initialData?: TeacherProfile | null;
}

const TeacherProfileView: React.FC<Props> = ({ onSave, initialData }) => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    schoolName: '',
    subjects: ''
  });
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(undefined);
  
  const [showPhotoChoice, setShowPhotoChoice] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (initialData) {
      setFormData({
        fullName: initialData.fullName,
        email: initialData.email,
        schoolName: initialData.schoolName,
        subjects: initialData.subjects.join(', ')
      });
      setPhotoUrl(initialData.photoUrl);
    }
  }, [initialData]);

  // Cleanup camera stream on unmount
  useEffect(() => {
    return () => stopCamera();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      id: initialData?.id || generateId(),
      fullName: formData.fullName,
      email: formData.email,
      schoolName: formData.schoolName,
      subjects: formData.subjects.split(',').map(s => s.trim()).filter(s => s !== ''),
      photoUrl: photoUrl
    });
    if (initialData) navigate('/');
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 480 } } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        setShowCamera(true);
        setShowPhotoChoice(false);
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      alert("Could not access camera. Please check your browser permissions.");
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
      const size = Math.min(videoRef.current.videoWidth, videoRef.current.videoHeight);
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Center crop for a square avatar
        const startX = (videoRef.current.videoWidth - size) / 2;
        const startY = (videoRef.current.videoHeight - size) / 2;
        ctx.drawImage(videoRef.current, startX, startY, size, size, 0, 0, size, size);
        setPhotoUrl(canvas.toDataURL('image/jpeg'));
        stopCamera();
      }
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
    setShowPhotoChoice(false);
  };

  return (
    <div className="max-w-xl mx-auto py-16 px-6">
      {initialData && (
        <button onClick={() => navigate(-1)} className="mb-6 flex items-center text-slate-500 hover:text-blue-600 font-semibold group transition-colors">
          <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center mr-2 group-hover:bg-blue-100 transition-colors">
            <ArrowLeft size={18} />
          </div>
          Back
        </button>
      )}
      
      <div className="bg-white rounded-[3rem] shadow-2xl shadow-slate-200 border-4 border-slate-50 p-10 relative overflow-hidden">
        {/* Notebook decorative edge */}
        <div className="absolute left-0 top-10 bottom-10 w-2 flex flex-col justify-around pointer-events-none">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="w-4 h-4 bg-slate-100 rounded-full -ml-2 border border-slate-200 shadow-inner"></div>
          ))}
        </div>

        <div className="text-center mb-10">
          <div 
            className="w-32 h-32 bg-blue-50 rounded-[2.5rem] flex items-center justify-center mx-auto mb-6 border-4 border-white shadow-xl relative group cursor-pointer overflow-hidden rotate-2 hover:rotate-0 transition-all duration-300"
            onClick={() => setShowPhotoChoice(true)}
          >
            {photoUrl ? (
              <img src={photoUrl} alt="Teacher" className="w-full h-full object-cover" />
            ) : (
              <User className="text-blue-600 w-16 h-16" />
            )}
            <div className="absolute inset-0 bg-blue-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white">
              <Camera size={28} />
              <span className="text-[10px] font-black mt-1 uppercase tracking-widest">Update Photo</span>
            </div>
          </div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tight">{initialData ? 'Staff Room' : 'Teacher Setup'}</h2>
          <p className="text-slate-400 mt-2 font-medium italic">
            {initialData ? 'Managing your professional record book.' : 'Register your profile to begin tracking assessments.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Professional Name</label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 w-5 h-5" />
                <input
                  required
                  type="text"
                  className="w-full pl-12 pr-6 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-blue-500 focus:outline-none font-bold text-lg transition-colors"
                  placeholder="e.g. Cikgu Aminah"
                  value={formData.fullName}
                  onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 w-5 h-5" />
                <input
                  required
                  type="email"
                  className="w-full pl-12 pr-6 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-blue-500 focus:outline-none font-bold text-lg transition-colors"
                  placeholder="aminah@school.edu.my"
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Institution Name</label>
              <div className="relative">
                <School className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 w-5 h-5" />
                <input
                  required
                  type="text"
                  className="w-full pl-12 pr-6 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-blue-500 focus:outline-none font-bold text-lg transition-colors"
                  placeholder="SK Damansara Utama"
                  value={formData.schoolName}
                  onChange={e => setFormData({ ...formData, schoolName: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Subjects (Comma separated)</label>
              <div className="relative">
                <Book className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 w-5 h-5" />
                <input
                  required
                  type="text"
                  className="w-full pl-12 pr-6 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-blue-500 focus:outline-none font-bold text-lg transition-colors"
                  placeholder="English, Mathematics, Science"
                  value={formData.subjects}
                  onChange={e => setFormData({ ...formData, subjects: e.target.value })}
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-5 bg-blue-600 text-white font-black text-xl rounded-2xl hover:bg-blue-700 transition-all shadow-xl shadow-blue-100 border-b-8 border-blue-800 active:translate-y-1 active:border-b-4 mt-8"
          >
            {initialData ? 'UPDATE PROFILE' : 'FINISH SETUP'}
          </button>
        </form>
      </div>

      {/* Hidden File Input */}
      <input 
        type="file" 
        ref={fileInputRef} 
        className="hidden" 
        accept="image/*" 
        onChange={handlePhotoUpload} 
      />

      {/* Choice Modal for Photo */}
      {showPhotoChoice && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-[110] flex items-center justify-center p-6">
          <div className="bg-white rounded-[3rem] w-full max-w-sm p-10 shadow-2xl relative border-8 border-slate-100">
            <button onClick={() => setShowPhotoChoice(false)} className="absolute right-8 top-8 text-slate-300 hover:text-slate-600 transition-colors"><X size={32}/></button>
            <h2 className="text-2xl font-black text-slate-900 mb-8 text-center">Profile Photo</h2>
            <div className="space-y-4">
              <button 
                type="button"
                onClick={startCamera}
                className="w-full flex items-center space-x-6 p-6 rounded-3xl bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white transition-all font-black text-lg group"
              >
                <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white flex items-center justify-center group-hover:bg-white group-hover:text-blue-600 transition-colors">
                  <Camera size={28} />
                </div>
                <span>TAKE PHOTO</span>
              </button>
              <button 
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center space-x-6 p-6 rounded-3xl bg-slate-50 text-slate-700 hover:bg-slate-200 transition-all font-black text-lg group"
              >
                <div className="w-14 h-14 rounded-2xl bg-slate-400 text-white flex items-center justify-center group-hover:bg-slate-600 transition-colors">
                  <Upload size={28} />
                </div>
                <span>FROM GALLERY</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Camera Viewfinder Modal */}
      {showCamera && (
        <div className="fixed inset-0 bg-slate-900/95 z-[120] flex flex-col items-center justify-center p-6 backdrop-blur-xl">
          <div className="relative w-full max-w-lg aspect-square bg-black rounded-[3rem] overflow-hidden shadow-2xl border-8 border-white/10">
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              className="w-full h-full object-cover"
            />
            {/* Viewfinder Circle Overlay */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
               <div className="w-64 h-64 border-2 border-white/40 rounded-full border-dashed shadow-[0_0_0_1000px_rgba(0,0,0,0.5)]"></div>
            </div>
            
            <button 
              onClick={stopCamera} 
              className="absolute top-8 right-8 p-4 bg-black/60 text-white rounded-full hover:bg-black transition-all"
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
              className="w-24 h-24 bg-white rounded-full border-8 border-slate-300 flex items-center justify-center shadow-xl active:scale-90 transition-all"
            >
              <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center text-white">
                <Camera size={40} />
              </div>
            </button>
            <button 
              onClick={capturePhoto}
              className="p-5 bg-emerald-500 text-white rounded-full hover:bg-emerald-600 transition-all border-4 border-emerald-400"
            >
              <Check size={32} strokeWidth={3} />
            </button>
          </div>
          <p className="mt-8 text-white/40 font-black uppercase tracking-widest text-sm">Align your face within the circle</p>
        </div>
      )}
    </div>
  );
};

export default TeacherProfileView;
