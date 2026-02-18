import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { 
  Book, 
  Settings, 
  LogOut, 
  LayoutDashboard, 
  BarChart2, 
  Pencil, 
  Backpack, 
  Ruler, 
  GraduationCap,
  ClipboardList,
  Apple
} from 'lucide-react';

import { AppData, TeacherProfile, ClassRoom, Student, Assessment, generateId } from './types';
import DashboardView from './views/DashboardView';
import TeacherProfileView from './views/TeacherProfileView';
import ClassDetailView from './views/ClassDetailView';
import StudentProfileView from './views/StudentProfileView';
import AssessmentFormView from './views/AssessmentFormView';
import ReportView from './views/ReportView';
import BulkAssessmentFormView from './views/BulkAssessmentFormView';

const STORAGE_KEY = 'edutrack_v1_data';

const App: React.FC = () => {
  const [data, setData] = useState<AppData>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : {};
    return {
      teacher: parsed.teacher || null,
      classes: parsed.classes || [],
      students: parsed.students || [],
      assessments: parsed.assessments || [],
      dskpData: parsed.dskpData || {}
    };
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  const updateTeacher = (teacher: TeacherProfile) => {
    setData(prev => ({ ...prev, teacher }));
  };

  const addClass = (newClass: ClassRoom) => {
    setData(prev => ({ ...prev, classes: [...(prev.classes || []), newClass] }));
  };

  const updateClass = (updatedClass: ClassRoom) => {
    setData(prev => ({
      ...prev,
      classes: (prev.classes || []).map(c => c.id === updatedClass.id ? updatedClass : c)
    }));
  };

  const deleteClass = (classId: string) => {
    setData(prev => ({
      ...prev,
      classes: (prev.classes || []).filter(c => c.id !== classId),
      students: (prev.students || []).filter(s => s.classId === classId)
    }));
  };

  const addStudent = (student: Student) => {
    setData(prev => ({ ...prev, students: [...(prev.students || []), student] }));
  };

  const updateStudent = (updatedStudent: Student) => {
    setData(prev => ({
      ...prev,
      students: (prev.students || []).map(s => s.id === updatedStudent.id ? updatedStudent : s)
    }));
  };

  const deleteStudent = (studentId: string) => {
    setData(prev => ({
      ...prev,
      students: (prev.students || []).filter(s => s.id !== studentId),
      assessments: (prev.assessments || []).filter(a => a.studentId !== studentId)
    }));
  };

  const addBulkStudents = (students: Student[]) => {
    setData(prev => ({ ...prev, students: [...(prev.students || []), ...students] }));
  };

  const addAssessment = (assessment: Assessment) => {
    setData(prev => {
      const assessments = prev.assessments || [];
      const students = prev.students || [];
      
      const updatedStudents = students.map(s => {
        if (s.id === assessment.studentId) {
          const currentSubjects = s.enrolledSubjects || [];
          if (!currentSubjects.includes(assessment.subject)) {
            return { ...s, enrolledSubjects: [...currentSubjects, assessment.subject] };
          }
        }
        return s;
      });
      return { 
        ...prev, 
        assessments: [...assessments, assessment],
        students: updatedStudents
      };
    });
  };

  const addBulkAssessments = (newAssessments: Assessment[]) => {
    setData(prev => {
      const assessments = prev.assessments || [];
      const students = prev.students || [];
      
      // Update subjects for all affected students
      const updatedStudents = students.map(s => {
        const hasAssessmentInBulk = newAssessments.find(a => a.studentId === s.id);
        if (hasAssessmentInBulk) {
          const currentSubjects = s.enrolledSubjects || [];
          if (!currentSubjects.includes(hasAssessmentInBulk.subject)) {
            return { ...s, enrolledSubjects: [...currentSubjects, hasAssessmentInBulk.subject] };
          }
        }
        return s;
      });

      return {
        ...prev,
        assessments: [...assessments, ...newAssessments],
        students: updatedStudents
      };
    });
  };

  const addDSKP = (subject: string, topics: any[]) => {
    setData(prev => ({
      ...prev,
      dskpData: { ...(prev.dskpData || {}), [subject]: topics }
    }));
  };

  const importSharedData = (importString: string) => {
    try {
      const decoded = JSON.parse(atob(importString));
      const { sharedClass, sharedStudents, sharedAssessments } = decoded;
      
      if (data.classes.find(c => c.id === sharedClass.id)) {
        alert("This class is already in your record book!");
        return;
      }

      setData(prev => ({
        ...prev,
        classes: [...(prev.classes || []), sharedClass],
        students: [...(prev.students || []), ...sharedStudents],
        assessments: [...(prev.assessments || []), ...sharedAssessments]
      }));
      alert(`Successfully joined class: ${sharedClass.name}`);
    } catch (e) {
      alert("Invalid Sync Code. Please ask the pairing teacher for a new code.");
    }
  };

  return (
    <HashRouter>
      <div className="min-h-screen flex flex-col md:flex-row relative overflow-x-hidden">
        {/* Decorative elements */}
        <div className="no-print pointer-events-none fixed inset-0 z-0">
          <Pencil className="absolute top-20 right-[-20px] text-slate-300 w-32 h-32 opacity-20 rotate-45" />
          <Ruler className="absolute bottom-10 left-[-20px] text-slate-300 w-40 h-40 opacity-20 -rotate-12" />
          <Backpack className="absolute top-1/2 left-10 text-slate-300 w-24 h-24 opacity-10" />
        </div>

        {data.teacher && <Sidebar teacher={data.teacher} />}
        
        <main className="flex-1 overflow-y-auto relative z-10">
          {!data.teacher ? (
            <TeacherProfileView onSave={updateTeacher} />
          ) : (
            <div className="max-w-6xl mx-auto py-8">
               <Routes>
                <Route path="/" element={<DashboardView data={data} onAddClass={addClass} onUpdateClass={updateClass} onDeleteClass={deleteClass} onImportShared={importSharedData} />} />
                <Route path="/settings" element={<TeacherProfileView onSave={updateTeacher} initialData={data.teacher} />} />
                <Route 
                  path="/class/:classId" 
                  element={
                    <ClassDetailView 
                      data={data} 
                      onAddStudent={addStudent} 
                      onUpdateStudent={updateStudent}
                      onDeleteStudent={deleteStudent}
                      onBulkStudents={addBulkStudents} 
                      onAddDSKP={addDSKP}
                      onUpdateClass={updateClass}
                    />
                  } 
                />
                <Route 
                  path="/class/:classId/bulk-assess" 
                  element={<BulkAssessmentFormView data={data} onSaveBulk={addBulkAssessments} />} 
                />
                <Route 
                  path="/student/:studentId" 
                  element={<StudentProfileView data={data} onUpdateStudent={updateStudent} />} 
                />
                <Route 
                  path="/student/:studentId/assess" 
                  element={<AssessmentFormView data={data} onSave={addAssessment} />} 
                />
                <Route 
                  path="/reports" 
                  element={<ReportView data={data} />} 
                />
              </Routes>
            </div>
          )}
        </main>
      </div>
    </HashRouter>
  );
};

const Sidebar: React.FC<{ teacher: TeacherProfile }> = ({ teacher }) => {
  const location = useLocation();

  const NavItem = ({ to, icon: Icon, label }: { to: string, icon: any, label: string }) => {
    const isActive = location.pathname === to || (to === '/' && location.pathname === '/');
    return (
      <Link 
        to={to} 
        className={`flex items-center space-x-3 px-6 py-4 rounded-xl transition-all ${
          isActive 
            ? 'bg-amber-400 text-slate-900 shadow-md font-bold' 
            : 'text-white/80 hover:bg-white/10 font-medium'
        }`}
      >
        <Icon size={24} strokeWidth={isActive ? 3 : 2} />
        <span className="text-lg">{label}</span>
      </Link>
    );
  };

  return (
    <aside className="w-full md:w-80 chalkboard-bg text-white p-6 flex flex-col sticky top-0 md:h-screen shadow-2xl z-20 no-print border-r-8 border-amber-900/10">
      <div className="flex items-center space-x-4 mb-12 mt-4">
        <div className="w-14 h-14 bg-amber-400 rounded-2xl flex items-center justify-center rotate-3 sticker">
          <Book className="text-[#2d5a27]" size={32} />
        </div>
        <div>
          <h1 className="text-3xl font-black marker-font leading-none text-white drop-shadow-sm">EduTrack</h1>
          <span className="text-[10px] font-bold uppercase tracking-widest text-amber-200">Staff Room</span>
        </div>
      </div>

      <nav className="flex-1 space-y-3">
        <NavItem to="/" icon={LayoutDashboard} label="Notice Board" />
        <NavItem to="/reports" icon={ClipboardList} label="Grade Book" />
        <NavItem to="/settings" icon={Settings} label="Teacher Profile" />
      </nav>

      <div className="mt-auto pt-6 border-t border-white/10">
        <div className="flex items-center space-x-4 mb-8 p-3 rounded-2xl bg-black/10 border border-white/5">
          <div className="w-12 h-12 rounded-xl border-2 border-amber-400 overflow-hidden sticker">
            {teacher.photoUrl ? (
              <img src={teacher.photoUrl} alt={teacher.fullName} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-amber-100 text-[#2d5a27] font-black text-xl">
                {teacher.fullName.charAt(0)}
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-black text-amber-300 truncate leading-none mb-1">{teacher.fullName}</p>
            <p className="text-[10px] text-white/50 truncate font-bold uppercase tracking-wide">{teacher.schoolName}</p>
          </div>
        </div>
        
        <button 
          onClick={() => { if(confirm('Logout and clear all local session data?')) { localStorage.clear(); window.location.href = '/'; } }}
          className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-red-500/20 text-red-200 hover:bg-red-500 hover:text-white rounded-xl transition-all font-bold border border-red-500/20"
        >
          <LogOut size={18} />
          <span>Exit App</span>
        </button>
      </div>
    </aside>
  );
};

export default App;