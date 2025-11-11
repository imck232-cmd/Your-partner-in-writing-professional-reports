import React, { useMemo, useState } from 'react';
import { Report, Teacher, GeneralEvaluationReport, ClassSessionEvaluationReport, EvaluationType, SpecialReport, Task, Meeting, PeerVisit, DeliverySheet } from '../types';
import { useLanguage } from '../i18n/LanguageContext';

interface PerformanceDashboardProps {
  reports: Report[];
  teachers: Teacher[];
  tasks: Task[];
  meetings: Meeting[];
  peerVisits: PeerVisit[];
  deliverySheets: DeliverySheet[];
}

type DashboardView = 'teacher_perf' | 'criteria_perf' | 'criteria_by_score' | 'other_works' | 'tasks_perf' | 'meetings_perf';

const StatsCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode }> = ({ title, value, icon }) => (
    <div className="bg-primary-light/10 p-4 rounded-lg flex items-center gap-4">
        <div className="bg-primary-light p-3 rounded-full text-white">{icon}</div>
        <div>
            <p className="text-gray-600">{title}</p>
            <p className="text-2xl font-bold text-primary">{value}</p>
        </div>
    </div>
);

const PerformanceDashboard: React.FC<PerformanceDashboardProps> = (props) => {
  const { reports, teachers, tasks, meetings, peerVisits, deliverySheets } = props;
  const { t } = useLanguage();
  const [filterType, setFilterType] = useState<EvaluationType | 'all'>('all');
  const [activeView, setActiveView] = useState<DashboardView>('teacher_perf');
  
  const teacherMap = useMemo(() => new Map(teachers.map(t => [t.id, t.name])), [teachers]);

  const filteredReports = useMemo(() => {
    if (filterType === 'all') return reports;
    return reports.filter(r => r.evaluationType === filterType);
  }, [reports, filterType]);

  const calculateReportPercentage = (report: Report): number => {
    let allScores: number[] = [];
    let maxScorePerItem = 4;
    
    if (report.evaluationType === 'general' || report.evaluationType === 'special') {
        const criteria = (report as GeneralEvaluationReport | SpecialReport).criteria;
        if (!criteria || criteria.length === 0) return 0;
        allScores = criteria.map(c => c.score);
    } else if (report.evaluationType === 'class_session') {
        const groups = (report as ClassSessionEvaluationReport).criterionGroups;
        if (!groups || groups.length === 0) return 0;
        allScores = groups.flatMap(g => g.criteria).map(c => c.score);
    }
    
    if (allScores.length === 0) return 0;
    const totalScore = allScores.reduce((sum, score) => sum + score, 0);
    const maxPossibleScore = allScores.length * maxScorePerItem;
    if (maxPossibleScore === 0) return 0;
    return (totalScore / maxPossibleScore) * 100;
  };

  // --- Teacher Performance (from reports) ---
  const teacherPerformance = useMemo(() => {
    const performance: { [teacherId: string]: { total: number; count: number } } = {};
    filteredReports.forEach(report => {
      if (!performance[report.teacherId]) {
        performance[report.teacherId] = { total: 0, count: 0 };
      }
      performance[report.teacherId].total += calculateReportPercentage(report);
      performance[report.teacherId].count += 1;
    });

    return Object.entries(performance)
      .map(([teacherId, data]) => ({
        teacherId,
        name: teacherMap.get(teacherId) || 'Unknown',
        average: data.count > 0 ? data.total / data.count : 0,
      }))
      .sort((a, b) => b.average - a.average);
  }, [filteredReports, teacherMap]);
  
  // --- Criteria Performance (from reports) ---
  const criteriaPerformance = useMemo(() => {
    const criteriaData: { [label: string]: { totalScore: number; count: number } } = {};
    filteredReports.forEach(report => {
      let allCriteria = [];
      if(report.evaluationType === 'general' || report.evaluationType === 'special') {
          const currentReport = (report as GeneralEvaluationReport | SpecialReport);
          if (currentReport.criteria) allCriteria = currentReport.criteria;
      } else if (report.evaluationType === 'class_session') {
          const currentReport = (report as ClassSessionEvaluationReport);
          if (currentReport.criterionGroups) allCriteria = currentReport.criterionGroups.flatMap(g => g.criteria);
      }
      
      allCriteria.forEach(criterion => {
        if (!criteriaData[criterion.label]) {
          criteriaData[criterion.label] = { totalScore: 0, count: 0 };
        }
        criteriaData[criterion.label].totalScore += criterion.score;
        criteriaData[criterion.label].count += 1;
      });
    });

    const calculated = Object.entries(criteriaData).map(([label, data]) => ({
      label,
      average: data.count > 0 ? (data.totalScore / (data.count * 4)) * 100 : 0,
    }));
    
    const sorted = calculated.sort((a,b) => b.average - a.average);
    return {
        top: sorted.slice(0, 10),
        bottom: calculated.sort((a,b) => a.average - b.average).slice(0, 10),
    }
  }, [filteredReports]);
  
  // --- Task Performance ---
  const taskPerformanceSummary = useMemo(() => {
    const totalTasks = tasks.length;
    if (totalTasks === 0) return { done: 0, notDone: 0, avgCompletion: 0 };
    const doneCount = tasks.filter(t => t.status === 'تم التنفيذ').length;
    const totalCompletion = tasks.reduce((sum, t) => sum + t.completionPercentage, 0);
    return {
      done: (doneCount / totalTasks) * 100,
      notDone: ((totalTasks - doneCount) / totalTasks) * 100,
      avgCompletion: totalCompletion / totalTasks,
    };
  }, [tasks]);

  const overallAveragePerformance = useMemo(() => {
    if (reports.length === 0) return 0;
    const total = reports.reduce((sum, r) => sum + calculateReportPercentage(r), 0);
    return total / reports.length;
  }, [reports]);

  const getViewButtonClass = (view: DashboardView) => `px-4 py-2 rounded-md font-semibold transition-colors ${activeView === view ? 'bg-primary text-white' : 'bg-gray-200 hover:bg-gray-300'}`;

  const renderContent = () => {
    switch (activeView) {
        case 'teacher_perf':
            return (
                <div className="p-4 border rounded-lg">
                    <h3 className="text-xl font-semibold mb-4 border-b pb-2 text-center">أداء الموظفين (مرتب تنازلياً)</h3>
                    <ul className="space-y-3 max-h-[60vh] overflow-y-auto">
                        {teacherPerformance.map((perf, index) => (
                            <li key={perf.teacherId} className="flex justify-between items-center p-3 bg-gray-50 rounded-md">
                            <span className="font-medium text-gray-800">{index + 1}. {perf.name}</span>
                            <span className="font-bold text-lg text-green-600">{perf.average.toFixed(2)}%</span>
                            </li>
                        ))}
                    </ul>
                </div>
            );
        case 'criteria_perf':
            return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <div className="p-4 border rounded-lg">
                        <h4 className="font-semibold text-green-700 text-center text-lg">أعلى 10 معايير أداءً</h4>
                        <ul className="list-decimal list-inside ps-4 mt-2">
                            {criteriaPerformance.top.map((c) => <li key={c.label}>{c.label}: <span className="font-bold">{c.average.toFixed(1)}%</span></li>)}
                        </ul>
                    </div>
                     <div className="p-4 border rounded-lg">
                        <h4 className="font-semibold text-red-700 text-center text-lg">أقل 10 معايير أداءً</h4>
                        <ul className="list-decimal list-inside ps-4 mt-2">
                            {criteriaPerformance.bottom.map((c) => <li key={c.label}>{c.label}: <span className="font-bold">{c.average.toFixed(1)}%</span></li>)}
                        </ul>
                    </div>
                </div>
            );
        case 'tasks_perf':
            return (
                <div className="p-4 border rounded-lg">
                    <h3 className="text-xl font-semibold mb-4 border-b pb-2 text-center">{t('taskReport')}</h3>
                    {/* Summary */}
                    <div className="mb-6">
                        <h4 className="font-semibold text-center mb-2">{t('summary')}</h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                            <div>
                                <p className="text-lg">{t('overallAveragePerformance')}</p>
                                <p className="text-3xl font-bold text-primary">{taskPerformanceSummary.avgCompletion.toFixed(1)}%</p>
                            </div>
                            <div>
                                <p>{t('completed')}</p>
                                <p className="text-2xl font-bold text-green-600">{taskPerformanceSummary.done.toFixed(1)}%</p>
                            </div>
                            <div>
                                <p>{t('notCompleted')}</p>
                                <p className="text-2xl font-bold text-red-600">{taskPerformanceSummary.notDone.toFixed(1)}%</p>
                            </div>
                        </div>
                    </div>
                    {/* Detailed List */}
                    <div>
                        <h4 className="font-semibold text-center mb-2">{t('allTasksAndProgress')}</h4>
                        <ul className="space-y-2 max-h-[40vh] overflow-y-auto p-2 bg-gray-50 rounded">
                            {tasks.map(task => (
                                <li key={task.id} className="flex justify-between items-center p-2 border-b">
                                    <span>{task.description}</span>
                                    <span className={`font-bold ${task.completionPercentage === 100 ? 'text-green-600' : 'text-yellow-600'}`}>{task.completionPercentage}%</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            );
        // Add other cases for meetings, etc.
        default: return null;
    }
  }


  return (
    <div className="p-6 bg-white rounded-lg shadow-lg space-y-6">
        <h2 className="text-2xl font-bold text-center text-primary">{t('performanceIndicators')}</h2>
        
        {/* Overall Stats */}
        <div className="p-4 rounded-lg bg-gray-100">
            <h3 className="text-lg font-bold text-center mb-4 text-gray-700">{t('comprehensivePerformanceUnit')}</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                 <StatsCard title={t('totalTeachers')} value={teachers.length} icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>} />
                 <StatsCard title={t('totalReports')} value={reports.length} icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>} />
                 <StatsCard title={t('overallAveragePerformance')} value={`${overallAveragePerformance.toFixed(2)}%`} icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>} />
            </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3 border-b pb-4">
            <button onClick={() => setActiveView('teacher_perf')} className={getViewButtonClass('teacher_perf')}>{t('specialReports')}</button>
            <button onClick={() => setActiveView('tasks_perf')} className={getViewButtonClass('tasks_perf')}>{t('taskReport')}</button>
            <button onClick={() => setActiveView('meetings_perf')} className={getViewButtonClass('meetings_perf')}>{t('meetingReport')}</button>
            <button onClick={() => setActiveView('criteria_perf')} className={getViewButtonClass('criteria_perf')}>أداء المعايير</button>
        </div>

        <div>
            {renderContent()}
        </div>
    </div>
  );
};

export default PerformanceDashboard;