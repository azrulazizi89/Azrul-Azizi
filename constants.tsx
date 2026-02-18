import React from 'react';
import { BookOpen, Edit3, MessageCircle, Headphones, Award, Star, TrendingUp, CheckCircle, BarChart2, Users, Pencil, Ruler, Calculator, Book, Apple, Backpack, Highlighter, GraduationCap } from 'lucide-react';
import { TPLevel, SkillType } from './types';

export const TP_DESCRIPTIONS: Record<TPLevel, string> = {
  [TPLevel.TP1]: 'Know basic knowledge (Tahu)',
  [TPLevel.TP2]: 'Understand and demonstrate basic skills (Tahu dan Faham)',
  [TPLevel.TP3]: 'Apply knowledge and skills in simple situations (Tahu, Faham dan Boleh Buat)',
  [TPLevel.TP4]: 'Apply knowledge and skills in various situations with good behavior (Tahu, Faham dan Boleh Buat dengan Beradab)',
  [TPLevel.TP5]: 'Apply knowledge and skills in complex situations with commendable behavior (Tahu, Faham dan Boleh Buat dengan Beradab Terpuji)',
  [TPLevel.TP6]: 'Apply knowledge and skills in unique situations and be a role model (Tahu, Faham dan Boleh Buat dengan Beradab Mithali)',
};

export const SKILL_ICONS: Record<SkillType, React.ReactNode> = {
  [SkillType.Reading]: <BookOpen className="w-5 h-5" />,
  [SkillType.Writing]: <Edit3 className="w-5 h-5" />,
  [SkillType.Speaking]: <MessageCircle className="w-5 h-5" />,
  [SkillType.Listening]: <Headphones className="w-5 h-5" />,
};

export const APP_THEME = {
  primary: '#2563EB', // Education Blue
  secondary: '#F59E0B', // School Bus Yellow
  success: '#10B981', // Success Green
  danger: '#EF4444', // Red Marking
  chalkboard: '#2d5a27', // Classic Chalkboard
  wood: '#78350f', // Desk wood
  paper: '#FFFFFF',
  notebook: '#FDFDF5',
};

export const SUBJECT_COLORS: Record<string, string> = {
  'English': 'bg-blue-500',
  'Mathematics': 'bg-red-500',
  'Science': 'bg-emerald-500',
  'History': 'bg-amber-600',
  'Arts': 'bg-purple-500',
  'Physical Education': 'bg-orange-500',
  'Default': 'bg-slate-500'
};

export const SchoolDoodles = {
  Pencil: <Pencil className="w-6 h-6" />,
  Ruler: <Ruler className="w-6 h-6" />,
  Book: <Book className="w-6 h-6" />,
  Apple: <Apple className="w-6 h-6" />,
  Backpack: <Backpack className="w-6 h-6" />,
  Highlighter: <Highlighter className="w-6 h-6" />,
  Graduation: <GraduationCap className="w-6 h-6" />,
};
