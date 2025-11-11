import React, { useState } from 'react';
import { Teacher, Report, CustomCriterion, SpecialReportTemplate, Syllabus, GeneralCriterion, SpecialReportPlacement, Task, Meeting, PeerVisit, DeliverySheet, BulkMessage } from '../types';
import { useLanguage } from '../i18n/LanguageContext';
import TeacherList from './TeacherList';
import ReportView from './ReportView';
import AggregatedReports from './AggregatedReports';
import PerformanceDashboard from './PerformanceDashboard';
import TaskPlan from './TaskPlan';
import SupervisoryTools from './SupervisoryTools';
import BulkMessageSender from './BulkMessageSender';

interface TeacherManagementProps {
  teachers: Teacher[];
  allTeachers: Teacher[];
  reports: Report[];
  customCriteria: CustomCriterion[];
  specialReportTemplates: SpecialReportTemplate[];
  syllabi: Syllabus[];
  tasks: Task[];
  meetings: Meeting[];
  peerVisits: PeerVisit[];
  deliverySheets: DeliverySheet[];
  bulkMessages: BulkMessage[];
  selectedSchool: string;
  addTeacher: (teacherData: Omit<Teacher, 'id' | 'schoolName'>, schoolName: string) => void;
  updateTeacher: (teacher: Teacher) => void;
  deleteTeacher: (teacherId: string) => void;
  saveReport: (report: Report) => void;
  deleteReport: (reportId: string) => void;
  saveCustomCriterion: (criterion: CustomCriterion) => void;
  saveSpecialReportTemplate: (template: SpecialReportTemplate) => void;
  deleteSpecialReportTemplate: (templateId: string) => void;
  saveSyllabus: (syllabus: Syllabus) => void;
  deleteSyllabus: (syllabusId: string) => void;
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
  saveMeeting: (meeting: Meeting) => void;
  setPeerVisits: React.Dispatch<React.SetStateAction<PeerVisit[]>>;
  setDeliverySheets: React.Dispatch<React.SetStateAction<DeliverySheet[]>>;
  setBulkMessages: React.Dispatch<React.SetStateAction<BulkMessage[]>>;
}

type View = 'teachers' | 'aggregated_reports' | 'performance_dashboard' | 'special_reports' | 'syllabus' | 'task_plan' | 'supervisory_tools' | 'bulk_message';

const AddCriterionModal: React.FC<{
    onClose: () => void;
    onSave: (criterion: CustomCriterion) => void;
    school: string;
    teachers: Teacher[];
}> = ({ onClose, onSave, school, teachers }) => {
    const { t } = useLanguage();
    const [label, setLabel] = useState('');
    const [type, setType] = useState<'general' | 'class_session'>('general');
    const [scope, setScope] = useState<'general' | 'specific'>('general');
    const [selectedTeacherIds, setSelectedTeacherIds] = useState<string[]>([]);

    const handleSave = () => {
        if (!label.trim()) return;
        const newCriterion: CustomCriterion = {
            id: `custom-g-${Date.now()}`,
            school,
            evaluationType: type,
            criterion: { id: `crit-${Date.now()}`, label: label.trim() },
            teacherIds: scope === 'specific' ? selectedTeacherIds : [],
        };
        onSave(newCriterion);
        onClose();
    };
    
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-lg space-y-4">
                <h3 className="text-xl font-bold text-primary">{t('addCriterion')}</h3>
                <input type="text" placeholder={t('criterionName')} value={label} onChange={e => setLabel(e.target.value)} className="w-full p-2 border rounded" />
                <select value={type} onChange={e => setType(e.target.value as any)} className="w-full p-2 border rounded">
                    <option value="general">{t('generalEvaluation')}</option>
                    <option value="class_session">{t('classSessionEvaluation')}</option>
                </select>
                <div>
                    <label className="font-semibold">{t('criterionScope')}</label>
                    <div className="flex gap-4 mt-2">
                        <label><input type="radio" name="scope" value="general" checked={scope === 'general'} onChange={() => setScope('general')} /> {t('scopeGeneral')}</label>
                        <label><input type="radio" name="scope" value="specific" checked={scope === 'specific'} onChange={() => setScope('specific')} /> {t('scopeSpecific')}</label>
                    </div>
                </div>
                {scope === 'specific' && (
                    <div className="max-h-40 overflow-y-auto border p-2 rounded">
                        {teachers.map(teacher => (
                            <div key={teacher.id}>
                                <label>
                                    <input 
                                        type="checkbox" 
                                        checked={selectedTeacherIds.includes(teacher.id)} 
                                        onChange={() => {
                                            setSelectedTeacherIds(prev => prev.includes(teacher.id) ? prev.filter(id => id !== teacher.id) : [...prev, teacher.id])
                                        }}
                                    />
                                    {teacher.name}
                                </label>
                            </div>
                        ))}
                    </div>
                )}
                 <div className="flex gap-4">
                    <button onClick={handleSave} className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700">{t('save')}</button>
                    <button onClick={onClose} className="px-6 py-2 bg-gray-500 text-white rounded hover:bg-gray-600">{t('cancel')}</button>
                </div>
            </div>
        </div>
    )
};


const TeacherManagement: React.FC<TeacherManagementProps> = (props) => {
  const { 
    teachers, allTeachers, reports, customCriteria, specialReportTemplates, syllabi, tasks, meetings, peerVisits, deliverySheets, bulkMessages, selectedSchool,
    addTeacher, updateTeacher, deleteTeacher, saveReport, deleteReport, saveCustomCriterion,
    saveSpecialReportTemplate, deleteSpecialReportTemplate, saveSyllabus, deleteSyllabus,
    setTasks, saveMeeting, setPeerVisits, setDeliverySheets, setBulkMessages
  } = props;

  const { t } = useLanguage();
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [activeView, setActiveView] = useState<View>('teachers');
  const [isAddingCriterion, setIsAddingCriterion] = useState(false);
  // --- Global settings state ---
  const [supervisorName, setSupervisorName] = useState('');
  const [semester, setSemester] = useState<'الأول' | 'الثاني'>('الأول');
  
  const handleSelectTeacher = (teacher: Teacher) => {
    setSelectedTeacher(teacher);
    setActiveView('teachers');
  };

  const handleBackToList = () => {
    setSelectedTeacher(null);
  };
  
  // Special Reports Manager Component Logic
  const SpecialReportsManager = () => {
      const [editingTemplate, setEditingTemplate] = useState<SpecialReportTemplate | null>(null);

      const handleNewTemplate = () => {
          setEditingTemplate({
              id: `srt-${Date.now()}`,
              schoolName: selectedSchool,
              name: '',
              criteria: [],
              placement: ['teacher_reports']
          });
      };
      
      const handleSaveTemplate = (template: SpecialReportTemplate) => {
          if (template.name.trim() && template.placement.length > 0) {
            saveSpecialReportTemplate(template);
            setEditingTemplate(null);
          } else {
            alert('يرجى إدخال اسم النموذج واختيار مكان واحد على الأقل.');
          }
      };

      const handlePlacementChange = (placement: SpecialReportPlacement, checked: boolean) => {
          if (!editingTemplate) return;
          const currentPlacements = editingTemplate.placement;
          if (checked) {
              if (!currentPlacements.includes(placement)) {
                  setEditingTemplate({...editingTemplate, placement: [...currentPlacements, placement]});
              }
          } else {
              setEditingTemplate({...editingTemplate, placement: currentPlacements.filter(p => p !== placement)});
          }
      };
      
      const addCriterionToTemplate = (template: SpecialReportTemplate) => {
          const newCriterionName = window.prompt(t('criterionName'));
          if(newCriterionName?.trim()){
              const newCriterion: Omit<GeneralCriterion, 'score'> = {
                  id: `scrit-${Date.now()}`,
                  label: newCriterionName.trim(),
              };
              setEditingTemplate({...template, criteria: [...template.criteria, newCriterion]});
          }
      };
      
      const removeCriterionFromTemplate = (template: SpecialReportTemplate, critId: string) => {
          setEditingTemplate({...template, criteria: template.criteria.filter(c => c.id !== critId)});
      };

      const placementOptions: {key: SpecialReportPlacement, label: string}[] = [
          {key: 'teacher_reports', label: t('placementInTeacherReports')},
          {key: 'main', label: t('placementInMainScreen')},
          {key: 'aggregated_reports', label: t('placementInAggregatedReports')},
          {key: 'performance_dashboard', label: t('placementInPerformanceDashboard')},
          {key: 'other', label: t('placement_other')},
      ];

      if (editingTemplate) {
          return (
              <div className="p-6 bg-white rounded-lg shadow-lg space-y-4">
                  <h3 className="text-xl font-bold text-primary">{t('newSpecialReportTemplate')}</h3>
                  <input type="text" placeholder={t('templateName')} value={editingTemplate.name} onChange={e => setEditingTemplate({...editingTemplate, name: e.target.value})} className="w-full p-2 border rounded" />
                  <div>
                    <h4 className="font-semibold mb-2">{t('placement')}</h4>
                    <div className="grid grid-cols-2 gap-2">
                        {placementOptions.map(opt => (
                            <label key={opt.key} className="flex items-center gap-2 p-2 bg-gray-100 rounded">
                                <input 
                                    type="checkbox" 
                                    checked={editingTemplate.placement.includes(opt.key)}
                                    onChange={e => handlePlacementChange(opt.key, e.target.checked)}
                                />
                                {opt.label}
                            </label>
                        ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                      <h4 className="font-semibold">{t('criteria')}</h4>
                      {editingTemplate.criteria.map(c => <div key={c.id} className="flex justify-between items-center p-2 bg-gray-100 rounded"><span>{c.label}</span><button onClick={() => removeCriterionFromTemplate(editingTemplate, c.id)} className="text-red-500">X</button></div>)}
                      <button onClick={() => addCriterionToTemplate(editingTemplate)} className="px-4 py-2 bg-sky-500 text-white rounded hover:bg-sky-600">+ {t('addNewCriterion')}</button>
                  </div>
                  <div className="flex gap-4">
                      <button onClick={() => handleSaveTemplate(editingTemplate)} className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700">{t('saveTemplate')}</button>
                      <button onClick={() => setEditingTemplate(null)} className="px-6 py-2 bg-gray-500 text-white rounded hover:bg-gray-600">{t('cancel')}</button>
                  </div>
              </div>
          )
      }

      return (
           <div className="p-6 bg-white rounded-lg shadow-lg space-y-4">
              <div className="flex justify-between items-center">
                  <h2 className="text-2xl font-bold text-primary">{t('specialReports')}</h2>
                  <button onClick={handleNewTemplate} className="px-4 py-2 bg-primary text-white font-bold rounded-lg hover:bg-opacity-90 transition-colors">+ {t('newSpecialReportTemplate')}</button>
              </div>
              {specialReportTemplates.length === 0 ? <p>{t('noSpecialTemplates')}</p> :
                  specialReportTemplates.map(template => (
                      <div key={template.id} className="p-3 border rounded flex justify-between items-center">
                          <span className="font-semibold">{template.name}</span>
                          <div>
                              <button onClick={() => setEditingTemplate(template)} className="text-blue-500 p-2">{t('edit')}</button>
                              <button onClick={() => window.confirm(t('confirmDelete')) && deleteSpecialReportTemplate(template.id)} className="text-red-500 p-2">{t('delete')}</button>
                          </div>
                      </div>
                  ))
              }
          </div>
      )
  };
  
  // Syllabus Manager Component Logic
  const SyllabusManager = () => {
    const [newSyllabus, setNewSyllabus] = useState<{subject: string; grade: string; topics: string} | null>(null);

    const handleSave = () => {
        if (newSyllabus && newSyllabus.subject.trim() && newSyllabus.grade.trim()) {
            saveSyllabus({
                id: `syl-${Date.now()}`,
                schoolName: selectedSchool,
                ...newSyllabus
            });
            setNewSyllabus(null);
        }
    };
    
    return (
        <div className="p-6 bg-white rounded-lg shadow-lg space-y-4">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-primary">{t('syllabusProgress')}</h2>
                <button onClick={() => setNewSyllabus({subject: '', grade: '', topics: ''})} className="px-4 py-2 bg-primary text-white font-bold rounded-lg hover:bg-opacity-90 transition-colors">+ {t('addNewSyllabus')}</button>
            </div>
            
            {newSyllabus && (
                <div className="p-4 border rounded space-y-3">
                    <input type="text" placeholder={t('subject')} value={newSyllabus.subject} onChange={e => setNewSyllabus({...newSyllabus, subject: e.target.value})} className="w-full p-2 border rounded" />
                    <input type="text" placeholder={t('grade')} value={newSyllabus.grade} onChange={e => setNewSyllabus({...newSyllabus, grade: e.target.value})} className="w-full p-2 border rounded" />
                    <textarea placeholder={t('topics')} value={newSyllabus.topics} onChange={e => setNewSyllabus({...newSyllabus, topics: e.target.value})} className="w-full p-2 border rounded h-32" />
                     <div className="flex gap-4">
                      <button onClick={handleSave} className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700">{t('saveSyllabus')}</button>
                      <button onClick={() => setNewSyllabus(null)} className="px-6 py-2 bg-gray-500 text-white rounded hover:bg-gray-600">{t('cancel')}</button>
                  </div>
                </div>
            )}

            <div className="space-y-3">
                {syllabi.map(s => (
                    <div key={s.id} className="p-4 border rounded">
                        <div className="flex justify-between items-start">
                           <div>
                             <h4 className="font-bold text-lg">{s.subject} - {s.grade}</h4>
                             <p className="whitespace-pre-wrap text-gray-600 mt-2">{s.topics}</p>
                           </div>
                           <button onClick={() => window.confirm(t('confirmDelete')) && deleteSyllabus(s.id)} className="text-red-500 p-2 text-sm">{t('delete')}</button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
  };


  const renderView = () => {
    switch (activeView) {
      case 'task_plan':
        return <TaskPlan tasks={tasks} setTasks={setTasks} />;
      case 'supervisory_tools':
        return <SupervisoryTools 
                    meetings={meetings} 
                    saveMeeting={saveMeeting} 
                    peerVisits={peerVisits} 
                    setPeerVisits={setPeerVisits} 
                    deliverySheets={deliverySheets} 
                    setDeliverySheets={setDeliverySheets}
                    allTeachers={teachers}
                />;
      case 'bulk_message':
        return <BulkMessageSender 
                    messages={bulkMessages} 
                    setMessages={setBulkMessages} 
                    teachers={teachers} 
                />;
      case 'aggregated_reports':
        return <AggregatedReports reports={reports} teachers={teachers} tasks={tasks} meetings={meetings} peerVisits={peerVisits} deliverySheets={deliverySheets} />;
      case 'performance_dashboard':
        return <PerformanceDashboard reports={reports} teachers={teachers} tasks={tasks} meetings={meetings} peerVisits={peerVisits} deliverySheets={deliverySheets} />;
      case 'special_reports':
        return <SpecialReportsManager />;
      case 'syllabus':
          return <SyllabusManager />;
      case 'teachers':
      default:
        if (selectedTeacher) {
          return <ReportView 
                    teacher={selectedTeacher} 
                    reports={reports.filter(r => r.teacherId === selectedTeacher.id)} 
                    customCriteria={customCriteria.filter(c => c.school === selectedSchool)}
                    specialReportTemplates={specialReportTemplates.filter(t => t.placement.includes('teacher_reports'))}
                    syllabi={syllabi}
                    onBack={handleBackToList} 
                    saveReport={saveReport} 
                    deleteReport={deleteReport} 
                    updateTeacher={updateTeacher} 
                    saveCustomCriterion={saveCustomCriterion}
                    // Pass global settings
                    supervisorName={supervisorName}
                    semester={semester}
                 />;
        }
        return (
            <>
                <div className="bg-white p-4 rounded-xl shadow-lg mb-6 flex flex-col md:flex-row items-center gap-4">
                    <input type="text" placeholder={t('supervisorName')} value={supervisorName} onChange={e => setSupervisorName(e.target.value)} className="p-2 border rounded w-full md:w-auto flex-grow" />
                    <div className="flex items-center gap-2">
                        <label className="font-semibold">{t('semesterLabel')}</label>
                        <select value={semester} onChange={e => setSemester(e.target.value as any)} className="p-2 border rounded w-full md:w-auto">
                            <option value="الأول">{t('semester1')}</option>
                            <option value="الثاني">{t('semester2')}</option>
                        </select>
                    </div>
                </div>
                <TeacherList teachers={teachers} onSelectTeacher={handleSelectTeacher} addTeacher={(data) => addTeacher(data, selectedSchool)} deleteTeacher={deleteTeacher} updateTeacher={updateTeacher} />
            </>
        );
    }
  };

  const getButtonClass = (view: View) => {
    return `px-5 py-2.5 rounded-lg font-bold transition-all text-sm md:text-base transform hover:scale-105 ${activeView === view ? 'bg-primary text-white shadow-md' : 'bg-white text-gray-600 hover:bg-gray-100'}`;
  }

  return (
    <div>
        {isAddingCriterion && <AddCriterionModal onClose={() => setIsAddingCriterion(false)} onSave={saveCustomCriterion} school={selectedSchool} teachers={allTeachers} />}
      <div className="flex flex-wrap justify-center gap-2 md:gap-4 mb-6">
        <button onClick={() => setActiveView('task_plan')} className={getButtonClass('task_plan')}>
          {t('taskPlan')}
        </button>
        <button onClick={() => setActiveView('supervisory_tools')} className={getButtonClass('supervisory_tools')}>
          {t('supervisoryTools')}
        </button>
        <button onClick={() => { setActiveView('teachers'); setSelectedTeacher(null); }} className={getButtonClass('teachers')}>
          {t('manageTeachersAndReports')}
        </button>
        <button onClick={() => setIsAddingCriterion(true)} className="px-5 py-2.5 rounded-lg font-bold transition-all text-sm md:text-base transform hover:scale-105 bg-sky-500 text-white hover:bg-sky-600">
            + {t('addCriterion')}
        </button>
         <button onClick={() => { setActiveView('syllabus'); setSelectedTeacher(null); }} className={getButtonClass('syllabus')}>
          {t('syllabusProgress')}
        </button>
        <button onClick={() => setActiveView('bulk_message')} className="p-2.5 rounded-lg transition-all transform hover:scale-105 bg-green-500 text-white hover:bg-green-600" title={t('bulkMessage')}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
                <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.894 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.886-.001 2.267.651 4.383 1.905 6.25l-.275 1.002 1.03 1.018zM8.718 7.243c.133-.336.434-.543.818-.576.43-.034.636.101.804.312.189.231.631 1.52.663 1.623.032.102.05.213-.016.344-.065.131-.229.213-.401.325-.202.129-.41.26-.552.404-.16.161-.318.35-.165.608.175.292.747 1.229 1.624 2.016.994.881 1.866 1.158 2.149 1.24.31.09.462.046.63-.122.19-.184.82-1.022.952-1.229.132-.206.264-.238.44-.152.195.094 1.306.685 1.518.79.212.105.356.161.404.248.048.088.028.471-.124.922-.152.452-.947.881-1.306.922-.32.034-1.127.02-1.748-.227-.753-.3-1.859-1.158-3.041-2.451-1.37-1.52-2.316-3.213-2.316-3.213s-.165-.286-.318-.553c-.152-.267-.32-.287-.462-.287-.132 0-.304.01-.462.01z"/>
            </svg>
        </button>
        <button onClick={() => { setActiveView('aggregated_reports'); setSelectedTeacher(null); }} className={getButtonClass('aggregated_reports')}>
          {t('aggregatedReports')}
        </button>
        <button onClick={() => { setActiveView('performance_dashboard'); setSelectedTeacher(null); }} className={getButtonClass('performance_dashboard')}>
          {t('performanceIndicators')}
        </button>
        <button onClick={() => { setActiveView('special_reports'); setSelectedTeacher(null); }} className={getButtonClass('special_reports')}>
          {t('specialReports')}
        </button>
      </div>
      {renderView()}
    </div>
  );
};

export default TeacherManagement;