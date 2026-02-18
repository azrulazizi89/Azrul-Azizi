import React, { useState } from 'react';
import { AppData, SkillType, TPLevel } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
// Added missing ClipboardList icon from lucide-react
import { Download, FileText, Printer, Award, TrendingUp, BarChart2, Book, Users, Apple, ChevronRight, ClipboardList } from 'lucide-react';

interface Props {
  data: AppData;
}

const ReportView: React.FC<Props> = ({ data }) => {
  const [selectedClassId, setSelectedClassId] = useState(data.classes[0]?.id || '');
  const [selectedSubject, setSelectedSubject] = useState(data.teacher?.subjects[0] || '');

  const classAssessments = data.assessments.filter(a => {
    const student = data.students.find(s => s.id === a.studentId);
    return student?.classId === selectedClassId && a.subject === selectedSubject;
  });

  const tpData = Object.values(TPLevel).map(tp => ({
    name: tp,
    count: classAssessments.filter(a => a.tpLevel === tp).length
  }));

  const skillData = [
    ...Object.values(SkillType).map(skill => {
      const assessments = classAssessments.filter(a => a.skill === skill);
      const avgTP = assessments.length > 0 
        ? assessments.reduce((acc, curr) => acc + parseInt(curr.tpLevel.replace('TP', '')), 0) / assessments.length
        : 0;
      return { name: skill, average: parseFloat(avgTP.toFixed(2)) };
    }),
    {
      name: 'General',
      average: (() => {
        const assessments = classAssessments.filter(a => !a.skill);
        const avgTP = assessments.length > 0 
          ? assessments.reduce((acc, curr) => acc + parseInt(curr.tpLevel.replace('TP', '')), 0) / assessments.length
          : 0;
        return parseFloat(avgTP.toFixed(2));
      })()
    }
  ];

  const handleExportCSV = () => {
    const currentClass = data.classes.find(c => c.id === selectedClassId);
    const studentsInClass = data.students.filter(s => s.classId === selectedClassId);
    const headers = ['Student Name', 'Overall Mastery', 'Reading', 'Writing', 'Speaking', 'Listening'];
    const rows = studentsInClass.map(student => {
      const getLatestForSkill = (skill: SkillType) => {
        const items = classAssessments.filter(a => a.studentId === student.id && a.skill === skill);
        return items.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0]?.tpLevel || '-';
      };
      const getLatestOverall = () => {
        const items = classAssessments.filter(a => a.studentId === student.id && !a.skill);
        return items.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0]?.tpLevel || '-';
      };
      return [student.name, getLatestOverall(), getLatestForSkill(SkillType.Reading), getLatestForSkill(SkillType.Writing), getLatestForSkill(SkillType.Speaking), getLatestForSkill(SkillType.Listening)];
    });
    const csvContent = [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Mastery_Report_${currentClass?.name}_${selectedSubject}.csv`);
    link.click();
  };

  const COLORS = ['#2563EB', '#8B5CF6', '#EC4899', '#F59E0B', '#10B981', '#6366F1'];

  const currentClass = data.classes.find(c => c.id === selectedClassId);

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto">
      {/* Report Banner - High Visual Impact */}
      <div className="bg-[#2d5a27] text-white p-12 rounded-[2.5rem] mb-12 shadow-2xl relative overflow-hidden border-b-[12px] border-amber-900/20 flex flex-col md:flex-row justify-between items-center gap-8">
         <div className="absolute top-[-50px] left-[-50px] opacity-10">
            <Award size={300} />
         </div>
         <div className="relative z-10 text-center md:text-left">
           <div className="flex items-center justify-center md:justify-start space-x-4 mb-4">
              <div className="w-16 h-16 bg-amber-400 text-slate-900 rounded-3xl flex items-center justify-center rotate-3 sticker">
                 <FileText size={36} />
              </div>
              <h1 className="text-5xl font-black marker-font tracking-tight text-white drop-shadow-md">Grade Book</h1>
           </div>
           <p className="text-amber-200 font-bold text-xl mb-4 italic">Performance Summary Report</p>
           <div className="flex flex-wrap justify-center md:justify-start items-center gap-4">
              <div className="bg-black/20 backdrop-blur-sm px-4 py-2 rounded-xl border border-white/10 flex items-center">
                 <Users size={18} className="text-amber-300 mr-2" />
                 <span className="font-bold">{currentClass?.name || 'Loading Class...'}</span>
              </div>
              <div className="bg-black/20 backdrop-blur-sm px-4 py-2 rounded-xl border border-white/10 flex items-center">
                 <Book size={18} className="text-amber-300 mr-2" />
                 <span className="font-bold">{selectedSubject}</span>
              </div>
           </div>
         </div>

         <div className="flex flex-col sm:flex-row md:flex-col gap-4 relative z-10 no-print">
            <button 
              onClick={handleExportCSV}
              className="flex items-center justify-center space-x-3 px-8 py-4 bg-white text-slate-900 font-black rounded-2xl shadow-xl hover:scale-105 active:scale-95 transition-all border-b-4 border-slate-200"
            >
              <Download size={22} />
              <span>EXPORT CSV</span>
            </button>
            <button 
              onClick={() => window.print()}
              className="flex items-center justify-center space-x-3 px-8 py-4 bg-amber-400 text-slate-900 font-black rounded-2xl shadow-xl hover:scale-105 active:scale-95 transition-all border-b-4 border-amber-600 sticker"
            >
              <Printer size={22} />
              <span>PRINT / PDF</span>
            </button>
         </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 mb-12 no-print">
        <div className="lg:col-span-2 space-y-2">
           <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Select Record Folder</label>
           <div className="relative">
             <select 
               className="w-full px-6 py-4 bg-white border-2 border-slate-100 rounded-2xl focus:border-amber-400 focus:outline-none font-black text-lg appearance-none paper-card shadow-sm"
               value={selectedClassId}
               onChange={e => setSelectedClassId(e.target.value)}
             >
               {data.classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
             </select>
             <ChevronRight className="absolute right-4 top-1/2 -translate-y-1/2 rotate-90 text-slate-300 pointer-events-none" />
           </div>
        </div>
        <div className="lg:col-span-2 space-y-2">
           <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Curriculum Subject</label>
           <div className="relative">
             <select 
               className="w-full px-6 py-4 bg-white border-2 border-slate-100 rounded-2xl focus:border-amber-400 focus:outline-none font-black text-lg appearance-none paper-card shadow-sm"
               value={selectedSubject}
               onChange={e => setSelectedSubject(e.target.value)}
             >
               {data.teacher?.subjects.map(s => <option key={s} value={s}>{s}</option>)}
             </select>
             <ChevronRight className="absolute right-4 top-1/2 -translate-y-1/2 rotate-90 text-slate-300 pointer-events-none" />
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-12">
        <div className="paper-card p-10 rounded-[2.5rem] bg-white">
          <h3 className="text-xl font-black text-slate-800 mb-10 flex items-center marker-font">
            <Award className="mr-3 text-blue-600" size={28} />
            Mastery Distribution
          </h3>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={tpData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontWeight: 'bold'}} className="font-numeric" />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontWeight: 'bold'}} className="font-numeric" />
                <Tooltip 
                  cursor={{fill: '#f8fafc'}}
                  contentStyle={{borderRadius: '20px', border: 'none', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.15)', fontWeight: 'bold'}}
                />
                <Bar dataKey="count" radius={[12, 12, 0, 0]}>
                   {tpData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="paper-card p-10 rounded-[2.5rem] bg-white">
          <h3 className="text-xl font-black text-slate-800 mb-10 flex items-center marker-font">
            <TrendingUp className="mr-3 text-emerald-600" size={28} />
            Average TP by Skill Area
          </h3>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={skillData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                <XAxis type="number" domain={[0, 6]} axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontWeight: 'bold'}} className="font-numeric" />
                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontWeight: 'bold'}} width={90} />
                <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{borderRadius: '20px'}} />
                <Bar dataKey="average" fill="#10b981" radius={[0, 12, 12, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Main Matrix - Handdrawn School Table Style */}
      <div className="paper-card p-12 rounded-[3rem] bg-white relative overflow-hidden">
        {/* Decorative Tape */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-amber-50 rounded-bl-[5rem] -mr-16 -mt-16 no-print"></div>
        
        <div className="flex items-center justify-between mb-12">
          <h3 className="text-3xl font-black text-slate-900 flex items-center marker-font">
            <ClipboardList className="mr-4 text-indigo-600" size={36} />
            Mastery Matrix
          </h3>
          <div className="bg-slate-50 px-5 py-2 rounded-2xl text-[10px] font-black text-slate-400 uppercase tracking-widest border border-slate-100">Live Classroom Data</div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left border-b-4 border-slate-100">
                <th className="pb-8 font-black text-slate-400 uppercase text-[12px] tracking-widest px-4">Student Name</th>
                <th className="pb-8 font-black text-blue-600 uppercase text-[12px] tracking-widest text-center px-4 bg-blue-50/50 rounded-t-3xl">Overall</th>
                <th className="pb-8 font-black text-slate-400 uppercase text-[12px] tracking-widest text-center px-4">Reading</th>
                <th className="pb-8 font-black text-slate-400 uppercase text-[12px] tracking-widest text-center px-4">Writing</th>
                <th className="pb-8 font-black text-slate-400 uppercase text-[12px] tracking-widest text-center px-4">Speaking</th>
                <th className="pb-8 font-black text-slate-400 uppercase text-[12px] tracking-widest text-center px-4">Listening</th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-slate-50">
              {data.students.filter(s => s.classId === selectedClassId).map(student => {
                const getLatestForSkill = (skill: SkillType) => {
                  const items = classAssessments.filter(a => a.studentId === student.id && a.skill === skill);
                  return items.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0]?.tpLevel || '-';
                };
                const getLatestOverall = () => {
                  const items = classAssessments.filter(a => a.studentId === student.id && !a.skill);
                  return items.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0]?.tpLevel || '-';
                };
                return (
                  <tr key={student.id} className="group hover:bg-slate-50/50 transition-colors">
                    <td className="py-8 font-black text-slate-800 px-4 text-xl">{student.name}</td>
                    <td className="py-8 text-center px-4 bg-blue-50/30">
                      <span className="inline-block w-14 py-2 bg-blue-600 text-white rounded-xl font-black text-xl font-numeric sticker">{getLatestOverall()}</span>
                    </td>
                    <td className="py-8 text-center px-4"><span className="font-black text-xl text-slate-500 font-numeric">{getLatestForSkill(SkillType.Reading)}</span></td>
                    <td className="py-8 text-center px-4"><span className="font-black text-xl text-slate-500 font-numeric">{getLatestForSkill(SkillType.Writing)}</span></td>
                    <td className="py-8 text-center px-4"><span className="font-black text-xl text-slate-500 font-numeric">{getLatestForSkill(SkillType.Speaking)}</span></td>
                    <td className="py-8 text-center px-4"><span className="font-black text-xl text-slate-500 font-numeric">{getLatestForSkill(SkillType.Listening)}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        
        {/* Quote/Sign-off Footer */}
        <div className="mt-16 pt-12 border-t-4 border-dashed border-slate-100 flex flex-col items-center">
           <Apple className="text-red-500 mb-3 animate-bounce" size={40} />
           <p className="marker-font text-slate-400 text-xl italic">"Keep up the great work!"</p>
           <p className="text-[10px] text-slate-300 font-black uppercase mt-4">Generated via EduTrack School Portal</p>
        </div>
      </div>
    </div>
  );
};

export default ReportView;