import React, { useState, useEffect, useMemo } from 'react';
import { Download, Calendar, Clock, FileSpreadsheet, Trash2, ChevronLeft, ChevronRight, User } from 'lucide-react';

// Types
type PunchRecord = {
  p1: string; // Entrée Matin
  p2: string; // Sortie Matin
  p3: string; // Entrée Aprem
  p4: string; // Sortie Aprem
};

type MonthlyData = Record<string, PunchRecord>; // key: YYYY-MM-DD

// Helper to calculate hours between two "HH:MM" strings
const calculateHours = (start: string, end: string): number => {
  if (!start || !end) return 0;
  const [h1, m1] = start.split(':').map(Number);
  const [h2, m2] = end.split(':').map(Number);
  
  const d1 = new Date(2000, 0, 1, h1, m1);
  const d2 = new Date(2000, 0, 1, h2, m2);
  
  if (d2 < d1) d2.setDate(d2.getDate() + 1); // handle overnight
  
  const diffMs = d2.getTime() - d1.getTime();
  return diffMs / (1000 * 60 * 60);
};

// Format hours to HH:MM format
const formatHours = (decimalHours: number): string => {
  if (decimalHours === 0) return '-';
  const h = Math.floor(decimalHours);
  const m = Math.round((decimalHours - h) * 60);
  return `${h}h${m.toString().padStart(2, '0')}`;
};

const MONTHS = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
];

export default function App() {
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [data, setData] = useState<MonthlyData>({});
  const [employeeName, setEmployeeName] = useState('');

  // Load data from localStorage on mount
  useEffect(() => {
    const savedData = localStorage.getItem('timesheet_data');
    const savedName = localStorage.getItem('timesheet_name');
    if (savedData) setData(JSON.parse(savedData));
    if (savedName) setEmployeeName(savedName);
  }, []);

  // Save data to localStorage when it changes
  useEffect(() => {
    localStorage.setItem('timesheet_data', JSON.stringify(data));
    localStorage.setItem('timesheet_name', employeeName);
  }, [data, employeeName]);

  const daysInMonth = useMemo(() => {
    return new Date(currentYear, currentMonth + 1, 0).getDate();
  }, [currentYear, currentMonth]);

  const handlePunchChange = (day: number, field: keyof PunchRecord, value: string) => {
    const dateKey = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    setData(prev => ({
      ...prev,
      [dateKey]: {
        ...(prev[dateKey] || { p1: '', p2: '', p3: '', p4: '' }),
        [field]: value
      }
    }));
  };

  const clearMonth = () => {
    if (window.confirm(`Êtes-vous sûr de vouloir effacer toutes les données de ${MONTHS[currentMonth]} ${currentYear} ?`)) {
      const newData = { ...data };
      for (let i = 1; i <= daysInMonth; i++) {
        const dateKey = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
        delete newData[dateKey];
      }
      setData(newData);
    }
  };

  const exportToCSV = () => {
    const rows = [
      ['Feuille de Pointage'],
      ['Employé:', employeeName],
      ['Mois:', `${MONTHS[currentMonth]} ${currentYear}`],
      [],
      ['Date', 'Jour', 'Entrée 1', 'Sortie 1', 'Entrée 2', 'Sortie 2', 'Total Heures']
    ];

    let totalMonthHours = 0;

    for (let i = 1; i <= daysInMonth; i++) {
      const date = new Date(currentYear, currentMonth, i);
      const dateKey = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      const dayName = date.toLocaleDateString('fr-FR', { weekday: 'short' });
      const record = data[dateKey] || { p1: '', p2: '', p3: '', p4: '' };
      
      const hours1 = calculateHours(record.p1, record.p2);
      const hours2 = calculateHours(record.p3, record.p4);
      const totalDayHours = hours1 + hours2;
      totalMonthHours += totalDayHours;

      rows.push([
        `${String(i).padStart(2, '0')}/${String(currentMonth + 1).padStart(2, '0')}/${currentYear}`,
        dayName,
        record.p1,
        record.p2,
        record.p3,
        record.p4,
        totalDayHours > 0 ? totalDayHours.toFixed(2).replace('.', ',') : ''
      ]);
    }

    rows.push([]);
    rows.push(['', '', '', '', '', 'TOTAL MOIS:', totalMonthHours.toFixed(2).replace('.', ',')]);

    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + rows.map(e => e.join(";")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Pointage_${employeeName || 'Employe'}_${MONTHS[currentMonth]}_${currentYear}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const prevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(y => y - 1);
    } else {
      setCurrentMonth(m => m - 1);
    }
  };

  const nextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(y => y + 1);
    } else {
      setCurrentMonth(m => m + 1);
    }
  };

  let totalMonthHours = 0;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-indigo-100 selection:text-indigo-900">
      <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8">
        
        {/* Header */}
        <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900 flex items-center gap-3">
              <Clock className="w-8 h-8 text-indigo-600" />
              Feuille de Pointage
            </h1>
            <p className="text-slate-500 mt-2 text-sm">Gérez vos heures de travail avec 4 pointages par jour.</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 items-center">
            <div className="relative w-full sm:w-64">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <User className="h-5 w-5 text-slate-400" />
              </div>
              <input
                type="text"
                placeholder="Nom de l'employé"
                value={employeeName}
                onChange={(e) => setEmployeeName(e.target.value)}
                className="block w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg leading-5 bg-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm transition-shadow"
              />
            </div>
            
            <button
              onClick={exportToCSV}
              className="w-full sm:w-auto flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-medium transition-colors shadow-sm"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Exporter (CSV)
            </button>
          </div>
        </header>

        {/* Controls */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden mb-6">
          <div className="p-4 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-50/50">
            <div className="flex items-center gap-4">
              <button onClick={prevMonth} className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-600">
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 min-w-[200px] justify-center">
                <Calendar className="w-5 h-5 text-indigo-600" />
                <span className="text-lg font-medium text-slate-900">
                  {MONTHS[currentMonth]} {currentYear}
                </span>
              </div>
              <button onClick={nextMonth} className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-600">
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
            
            <button
              onClick={clearMonth}
              className="flex items-center gap-2 text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-md text-sm font-medium transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Effacer le mois
            </button>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold w-24">Date</th>
                  <th className="px-4 py-3 font-semibold w-24">Jour</th>
                  <th className="px-4 py-3 font-semibold text-center bg-indigo-50/50">Entrée 1</th>
                  <th className="px-4 py-3 font-semibold text-center bg-indigo-50/50">Sortie 1</th>
                  <th className="px-4 py-3 font-semibold text-center bg-blue-50/50">Entrée 2</th>
                  <th className="px-4 py-3 font-semibold text-center bg-blue-50/50">Sortie 2</th>
                  <th className="px-4 py-3 font-semibold text-right w-32">Total Heures</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const day = i + 1;
                  const date = new Date(currentYear, currentMonth, day);
                  const isWeekend = date.getDay() === 0 || date.getDay() === 6;
                  const dateKey = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                  const record = data[dateKey] || { p1: '', p2: '', p3: '', p4: '' };
                  
                  const hours1 = calculateHours(record.p1, record.p2);
                  const hours2 = calculateHours(record.p3, record.p4);
                  const totalDayHours = hours1 + hours2;
                  totalMonthHours += totalDayHours;

                  return (
                    <tr 
                      key={day} 
                      className={`hover:bg-slate-50 transition-colors ${isWeekend ? 'bg-slate-50/50 text-slate-500' : 'bg-white'}`}
                    >
                      <td className="px-4 py-2 font-medium">
                        {String(day).padStart(2, '0')}/{String(currentMonth + 1).padStart(2, '0')}
                      </td>
                      <td className={`px-4 py-2 capitalize ${isWeekend ? 'text-slate-400' : 'text-slate-600'}`}>
                        {date.toLocaleDateString('fr-FR', { weekday: 'short' })}
                      </td>
                      
                      {/* Matin */}
                      <td className="px-2 py-2">
                        <input
                          type="time"
                          value={record.p1}
                          onChange={(e) => handlePunchChange(day, 'p1', e.target.value)}
                          className="w-full bg-transparent border border-slate-200 rounded px-2 py-1 text-center focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <input
                          type="time"
                          value={record.p2}
                          onChange={(e) => handlePunchChange(day, 'p2', e.target.value)}
                          className="w-full bg-transparent border border-slate-200 rounded px-2 py-1 text-center focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                        />
                      </td>

                      {/* Après-midi */}
                      <td className="px-2 py-2">
                        <input
                          type="time"
                          value={record.p3}
                          onChange={(e) => handlePunchChange(day, 'p3', e.target.value)}
                          className="w-full bg-transparent border border-slate-200 rounded px-2 py-1 text-center focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <input
                          type="time"
                          value={record.p4}
                          onChange={(e) => handlePunchChange(day, 'p4', e.target.value)}
                          className="w-full bg-transparent border border-slate-200 rounded px-2 py-1 text-center focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                        />
                      </td>

                      <td className="px-4 py-2 text-right font-mono font-medium text-slate-700">
                        {formatHours(totalDayHours)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-slate-50 border-t-2 border-slate-200">
                <tr>
                  <td colSpan={6} className="px-4 py-4 text-right font-semibold text-slate-700 uppercase tracking-wider text-xs">
                    Total du mois
                  </td>
                  <td className="px-4 py-4 text-right font-mono font-bold text-lg text-indigo-600">
                    {formatHours(totalMonthHours)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
        
        <div className="text-center text-sm text-slate-500">
          <p>Les données sont sauvegardées automatiquement sur votre navigateur.</p>
          <p>Utilisez le bouton "Exporter" pour télécharger la feuille au format CSV (compatible Google Sheets / Excel).</p>
        </div>
      </div>
    </div>
  );
}
