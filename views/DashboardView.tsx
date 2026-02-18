import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AppData, ClassRoom, generateId } from '../types';
import { Plus, Users, ChevronRight, GraduationCap, Edit2, Trash2, X, ClipboardList, Sparkles, Share2, Backpack, Apple, Ruler } from 'lucide-react';

interface Props {
  data: AppData;
  onAddClass: (newClass: ClassRoom) => void;
  onUpdateClass: (updatedClass: ClassRoom) => void;
  onDeleteClass: (classId: string) => void;
  onImportShared: (code: string) => void;
}

const DashboardView: React.FC<Props> = ({ data, onAddClass, onUpdateClass, onDeleteClass, onImportShared }) => {
  const [modalMode, setModalMode] = useState<'add' | 'edit' | 'import' | null>(null);
  const [editingClassId, setEditingClassId] = useState<string | null>(null);
  const [classFormData, setClassFormData] = useState({ name: '', academicYear: '' });
  const [syncCode, setSyncCode] = useState('');

  const handleOpenEdit = (e: React.MouseEvent, cls: ClassRoom) => {
    e.preventDefault();
    e.stopPropagation();
    setModalMode('edit');
    setEditingClassId(cls.id);
    setClassFormData({ name: cls.name, academicYear: cls.academicYear });
  };

  const handleDelete = (e: React.MouseEvent, classId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (confirm('Delete this folder? This will remove all student data contained within.')) {
      onDeleteClass(classId);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (modalMode === 'add') {
      onAddClass({
        id: generateId(),
        name: classFormData.name,
        academicYear: classFormData.academicYear,
        teacherId: data.teacher?.id || '',
        collaborators: []
      });
    } else if (modalMode === 'edit' && editingClassId) {
      onUpdateClass({
        id: editingClassId,
        name: classFormData.name,
        academicYear: classFormData.academicYear,
        teacherId: data.teacher?.id || ''
      });
    } else if (modalMode === 'import') {
      onImportShared(syncCode);
      setSyncCode('');
    }
    closeModal();
  };

  const closeModal = () => {
    setModalMode(null);
    setEditingClassId(null);
    setClassFormData({ name: '', academicYear: '' });
  };

  const folderColors = [
    'border-blue-500 bg-blue-50',
    'border-emerald-500 bg-emerald-50',
    'border-amber-500 bg-amber-50',
    'border-indigo-500 bg-indigo-50',
    'border-rose-500 bg-rose-50',
    'border-purple-500 bg-purple-50'
  ];

  const iconColors = [
    'text-blue-600 bg-blue-100',
    'text-emerald-600 bg-emerald-100',
    'text-amber-600 bg-amber-100',
    'text-indigo-600 bg-indigo-100',
    'text-rose-600 bg-rose-100',
    'text-purple-600 bg-purple-100'
  ];

  return (
    <div className="p-6 md:p-10">
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 mb-12">
        <div>
          <h1 className="text-5xl font-black tracking-tight text-slate-900 mb-2 marker-font">Notice Board</h1>
          <p className="text-slate-500 font-bold text-lg flex items-center">
            <Sparkles size={20} className="text-amber-500 mr-2" />
            Teaching {data.classes.length} groups this term.
          </p>
        </div>
        
        <div className="flex flex-wrap gap-4">
          <button 
            onClick={() => setModalMode('import')}
            className="bg-white hover:bg-slate-50 text-slate-700 px-6 py-4 rounded-2xl font-black text-lg flex items-center space-x-3 transition-all paper-card active:scale-95"
          >
            <Share2 size={24} />
            <span>Join Class</span>
          </button>
          <button 
            onClick={() => setModalMode('add')}
            className="bg-amber-400 hover:bg-amber-500 text-slate-900 px-8 py-4 rounded-2xl font-black text-lg flex items-center space-x-3 transition-all shadow-xl hover:scale-105 active:scale-95 border-b-4 border-amber-600 sticker"
          >
            <Plus size={24} strokeWidth={4} />
            <span>Add Class</span>
          </button>
        </div>
      </header>

      {/* Summary Widgets - Post-it Note Style */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
        <div className="paper-card p-8 rounded-3xl relative overflow-hidden group hover:-rotate-1 transition-transform bg-white/50 backdrop-blur-sm">
           <div className="flex justify-between items-start mb-4">
             <div className="p-3 bg-blue-100 text-blue-600 rounded-2xl"><Users size={32} /></div>
             <p className="text-5xl font-extrabold font-numeric text-blue-600">{(data.students || []).length}</p>
           </div>
           <p className="text-slate-500 font-black uppercase tracking-widest text-xs">Total Registered Students</p>
        </div>

        <div className="paper-card p-8 rounded-3xl relative overflow-hidden group hover:rotate-1 transition-transform bg-white/50 backdrop-blur-sm">
           <div className="flex justify-between items-start mb-4">
             <div className="p-3 bg-amber-100 text-amber-600 rounded-2xl"><Backpack size={32} /></div>
             <p className="text-5xl font-extrabold font-numeric text-amber-600">{(data.classes || []).length}</p>
           </div>
           <p className="text-slate-500 font-black uppercase tracking-widest text-xs">Active Class Folders</p>
        </div>

        <div className="paper-card p-8 rounded-3xl relative overflow-hidden group hover:-rotate-1 transition-transform bg-white/50 backdrop-blur-sm">
           <div className="flex justify-between items-start mb-4">
             <div className="p-3 bg-emerald-100 text-emerald-600 rounded-2xl"><ClipboardList size={32} /></div>
             <p className="text-5xl font-extrabold font-numeric text-emerald-600">{(data.assessments || []).length}</p>
           </div>
           <p className="text-slate-500 font-black uppercase tracking-widest text-xs">Logbook Entries</p>
        </div>
      </div>

      <div className="mb-10">
        <h2 className="text-2xl font-black text-slate-800 flex items-center marker-font mb-8">
           <GraduationCap className="mr-3 text-slate-400" size={32} />
           Classroom Archive
        </h2>

        {!data.classes || data.classes.length === 0 ? (
          <div className="paper-card border-4 border-dashed border-slate-200 rounded-[2.5rem] p-24 text-center">
            <div className="bg-slate-50 w-32 h-32 rounded-[2rem] flex items-center justify-center mx-auto mb-10 sticker rotate-3">
              <Apple className="text-slate-200" size={64} />
            </div>
            <h3 className="text-3xl font-black text-slate-800 mb-4">No Class Folders Yet</h3>
            <p className="text-slate-500 max-w-sm mx-auto font-medium text-lg italic">"Teachers open the door, but you must enter by yourself." - Start by creating a class folder.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {data.classes.map((cls, idx) => {
              const borderClass = folderColors[idx % folderColors.length];
              const iconClass = iconColors[idx % iconColors.length];
              const isCollaborator = cls.teacherId !== data.teacher?.id;
              
              return (
                <div key={cls.id} className="relative group">
                  <Link 
                    to={`/class/${cls.id}`}
                    className={`block relative z-10 p-8 rounded-[2rem] border-2 shadow-lg transition-all duration-300 group-hover:-translate-y-2 group-hover:rotate-1 paper-card ${borderClass}`}
                  >
                    {/* Folder Tab Visual */}
                    <div className={`absolute -top-3 left-10 w-24 h-6 rounded-t-xl z-[-1] border-2 border-b-0 ${borderClass}`}></div>
                    
                    <div className="flex justify-between items-start mb-10">
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center sticker ${iconClass}`}>
                        <GraduationCap size={32} />
                      </div>
                      <div className="flex space-x-1">
                        {!isCollaborator && (
                          <>
                            <button 
                              type="button"
                              onClick={(e) => handleOpenEdit(e, cls)}
                              className="p-2 text-slate-400 hover:text-blue-600 hover:bg-white rounded-xl transition-all"
                            >
                              <Edit2 size={18} />
                            </button>
                            <button 
                              type="button"
                              onClick={(e) => handleDelete(e, cls.id)}
                              className="p-2 text-slate-400 hover:text-red-500 hover:bg-white rounded-xl transition-all"
                            >
                              <Trash2 size={18} />
                            </button>
                          </>
                        )}
                        {isCollaborator && (
                           <div className="px-3 py-1 bg-white/80 rounded-lg text-[10px] font-black uppercase tracking-widest text-amber-600 border border-amber-100 sticker">Shared</div>
                        )}
                      </div>
                    </div>
                    
                    <div className="mb-8">
                      <h3 className="text-2xl font-black text-slate-800 mb-1 leading-tight">{cls.name}</h3>
                      <div className="flex items-center space-x-2 text-slate-500 font-bold text-sm">
                        <span className="font-numeric">{data.students.filter(s => s.classId === cls.id).length} Students</span>
                        <span>•</span>
                        <span className="font-numeric">{cls.academicYear}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-6 border-t border-slate-200/50">
                      <span className="font-black uppercase tracking-wider text-[10px] text-slate-400">View Roster</span>
                      <div className="w-10 h-10 bg-white text-slate-900 rounded-full flex items-center justify-center shadow-md group-hover:translate-x-1 transition-transform">
                        <ChevronRight size={24} strokeWidth={4} />
                      </div>
                    </div>
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Class/Import Modal */}
      {modalMode && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[100] flex items-center justify-center p-6">
          <div className="bg-white rounded-[2.5rem] w-full max-w-md p-10 shadow-2xl relative paper-card border-t-8 border-amber-400">
            <button onClick={closeModal} className="absolute right-6 top-6 text-slate-300 hover:text-slate-600 transition-colors"><X size={32}/></button>
            <div className="text-center mb-10">
              <h2 className="text-3xl font-black text-slate-900 tracking-tight marker-font">
                {modalMode === 'add' ? 'Create New Folder' : modalMode === 'edit' ? 'Update Folder' : 'Sync From Code'}
              </h2>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-6">
              {modalMode === 'import' ? (
                <div>
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3 px-1">Paste Sync Code</label>
                  <textarea
                    required
                    rows={5}
                    placeholder="Enter the long sync code provided by your colleague..."
                    className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-amber-500 focus:outline-none font-medium text-sm transition-colors resize-none"
                    value={syncCode}
                    onChange={e => setSyncCode(e.target.value)}
                  />
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3 px-1">Folder Name (Class)</label>
                    <input
                      autoFocus
                      required
                      type="text"
                      placeholder="e.g. 5 Science A"
                      className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-amber-500 focus:outline-none font-black text-xl transition-colors"
                      value={classFormData.name}
                      onChange={e => setClassFormData({ ...classFormData, name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3 px-1">Academic Year</label>
                    <input
                      required
                      type="text"
                      placeholder="e.g. 2024/2025"
                      className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-amber-500 focus:outline-none font-black text-xl transition-colors font-numeric"
                      value={classFormData.academicYear}
                      onChange={e => setClassFormData({ ...classFormData, academicYear: e.target.value })}
                    />
                  </div>
                </>
              )}
              <div className="flex space-x-3 pt-4">
                <button 
                  type="button"
                  onClick={closeModal}
                  className="flex-1 py-4 text-slate-500 font-black text-lg hover:bg-slate-50 rounded-2xl transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 py-4 bg-amber-400 text-slate-900 font-black text-lg rounded-2xl hover:bg-amber-500 transition-all shadow-lg border-b-4 border-amber-600 active:translate-y-1 active:border-b-0"
                >
                  {modalMode === 'import' ? 'Sync' : 'Confirm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardView;