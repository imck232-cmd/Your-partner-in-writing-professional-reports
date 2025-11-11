import React, { useState } from 'react';
import { Meeting, PeerVisit, DeliverySheet, DeliveryRecord, MeetingOutcome, SchoolCalendarEvent, Teacher } from '../types';
import { useLanguage } from '../i18n/LanguageContext';
import { exportPeerVisits, exportDeliveryRecords, exportMeeting } from '../lib/exportUtils';

type ToolView = 'meeting' | 'calendar' | 'peer_visit' | 'delivery';

// --- Meeting Minutes Component ---
const MeetingMinutesTool: React.FC<{
    meetings: Meeting[];
    saveMeeting: (meeting: Meeting) => void;
}> = ({ meetings, saveMeeting }) => {
    const { t } = useLanguage();
    const [currentMeeting, setCurrentMeeting] = useState<Meeting | null>(null);

    const handleNewMeeting = () => {
        setCurrentMeeting({
            id: `meet-${Date.now()}`,
            day: '', date: new Date().toISOString().split('T')[0], time: '',
            subject: '', attendees: '',
            outcomes: [{
                id: `out-${Date.now()}`,
                outcome: '', assignee: '', deadline: '', status: 'لم يتم', completionPercentage: 0
            }],
            signatures: {}
        });
    };

    const handleSave = () => {
        if (currentMeeting) {
            saveMeeting(currentMeeting);
            setCurrentMeeting(null);
        }
    };
    
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        if (!currentMeeting) return;
        setCurrentMeeting({...currentMeeting, [e.target.name]: e.target.value});
    };
    
    const handleOutcomeChange = (index: number, field: keyof MeetingOutcome, value: string | number) => {
        if (!currentMeeting) return;
        const newOutcomes = [...currentMeeting.outcomes];
        (newOutcomes[index] as any)[field] = value;
        setCurrentMeeting({...currentMeeting, outcomes: newOutcomes});

        // Add new row if the last one is being edited and is not empty
        if (index === currentMeeting.outcomes.length - 1 && newOutcomes[index].outcome.trim() !== '') {
            addOutcome();
        }
    };
    
    const addOutcome = () => {
        if (!currentMeeting) return;
        const newOutcome: MeetingOutcome = {
            id: `out-${Date.now()}`,
            outcome: '', assignee: '', deadline: '', status: 'لم يتم', completionPercentage: 0
        };
        setCurrentMeeting({...currentMeeting, outcomes: [...currentMeeting.outcomes, newOutcome]});
    }

    const handleSign = (attendeeName: string) => {
        if (!currentMeeting) return;
        const newSignatures = { ...currentMeeting.signatures };
        newSignatures[attendeeName] = t('signatureText');
        setCurrentMeeting({ ...currentMeeting, signatures: newSignatures });
    };

    if (currentMeeting) {
        const attendeeList = currentMeeting.attendees.split('\n').map(s => s.trim()).filter(Boolean);
        return (
            <div className="p-4 border rounded-lg space-y-4">
                <h3 className="text-xl font-bold text-primary">{t('meetingMinutes')}</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <input type="text" name="day" value={currentMeeting.day} onChange={handleChange} placeholder={t('meetingDay')} className="p-2 border rounded" />
                    <input type="date" name="date" value={currentMeeting.date} onChange={handleChange} className="p-2 border rounded" />
                    <input type="time" name="time" value={currentMeeting.time} onChange={handleChange} className="p-2 border rounded" />
                </div>
                <input type="text" name="subject" value={currentMeeting.subject} onChange={handleChange} placeholder={t('meetingWith')} className="w-full p-2 border rounded" />
                
                <div>
                    <h4 className="font-semibold mt-4">{t('meetingOutcomes')}</h4>
                    {currentMeeting.outcomes.map((outcome, index) => (
                        <div key={outcome.id} className="grid grid-cols-1 md:grid-cols-5 gap-2 mt-2 p-2 border rounded">
                            <input value={outcome.outcome} onChange={e => handleOutcomeChange(index, 'outcome', e.target.value)} placeholder={t('meetingOutcomes')} className="p-1 border rounded col-span-2" />
                            <input value={outcome.assignee} onChange={e => handleOutcomeChange(index, 'assignee', e.target.value)} placeholder={t('assignee')} className="p-1 border rounded" />
                            <input type="date" value={outcome.deadline} onChange={e => handleOutcomeChange(index, 'deadline', e.target.value)} className="p-1 border rounded" />
                            <select value={outcome.status} onChange={e => handleOutcomeChange(index, 'status', e.target.value)} className="p-1 border rounded">
                                <option value="لم يتم">{t('status_not_done')}</option>
                                <option value="قيد التنفيذ">{t('status_in_progress')}</option>
                                <option value="تم التنفيذ">{t('status_done')}</option>
                            </select>
                            <select value={outcome.completionPercentage} onChange={e => handleOutcomeChange(index, 'completionPercentage', e.target.value)} className="p-1 border rounded">
                                {[0, 25, 50, 75, 100].map(p => <option key={p} value={p}>{p}%</option>)}
                            </select>
                        </div>
                    ))}
                </div>

                <textarea name="attendees" value={currentMeeting.attendees} onChange={handleChange} placeholder={`${t('attendees')} (كل اسم في سطر)`} className="w-full p-2 border rounded h-24" />
                
                {attendeeList.length > 0 && (
                    <div>
                        <h4 className="font-semibold mt-4">{t('signature')}</h4>
                        <div className="space-y-2 p-2 border rounded">
                            {attendeeList.map(name => (
                                <div key={name} className="flex items-center justify-between">
                                    <span>{name}</span>
                                    <button onClick={() => handleSign(name)} className="text-sm bg-blue-500 text-white px-2 py-1 rounded">{t('sign')}</button>
                                </div>
                            ))}
                            <textarea value={Object.entries(currentMeeting.signatures).map(([name, sig]) => `${name}: ${sig}`).join('\n')} readOnly className="w-full p-2 border rounded bg-gray-100 h-24 mt-2" />
                        </div>
                    </div>
                )}


                 <div className="flex flex-wrap gap-4 pt-4 border-t">
                    <button onClick={handleSave} className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700">{t('saveWork')}</button>
                    <button onClick={() => setCurrentMeeting(null)} className="px-6 py-2 bg-gray-500 text-white rounded hover:bg-gray-600">{t('cancel')}</button>
                    <button onClick={() => exportMeeting('pdf', currentMeeting)} className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">{t('exportPdf')}</button>
                    <button onClick={() => exportMeeting('whatsapp', currentMeeting)} className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600">{t('sendToWhatsApp')}</button>
                </div>
            </div>
        )
    }

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold text-primary">{t('meetingMinutes')}</h3>
                <button onClick={handleNewMeeting} className="px-4 py-2 bg-primary text-white font-bold rounded-lg hover:bg-opacity-90 transition-colors">+ {t('addNewItem')}</button>
            </div>
             <div className="space-y-3">
                {meetings.map(meeting => (
                    <div key={meeting.id} className="p-4 border rounded">
                       <p className="font-semibold">{meeting.subject} - {meeting.date}</p>
                       <button onClick={() => setCurrentMeeting(meeting)} className="text-sm text-blue-600">{t('edit')}</button>
                    </div>
                ))}
             </div>
        </div>
    );
};


// --- School Calendar Component ---
const SchoolCalendarTool: React.FC<{}> = () => {
    const {t} = useLanguage();
    const [text, setText] = useState('');
    return (
        <div className="p-4 border rounded-lg space-y-4">
             <h3 className="text-xl font-bold text-primary">{t('schoolCalendar')}</h3>
             <textarea className="w-full p-2 border rounded h-40" value={text} onChange={e=>setText(e.target.value)} placeholder="ألصق النص هنا..."></textarea>
             <div className="flex gap-4">
                 <button className="px-4 py-2 bg-sky-500 text-white rounded">{t('uploadImage')}</button>
                 <button className="px-4 py-2 bg-sky-500 text-white rounded">{t('uploadFile')}</button>
             </div>
        </div>
    );
}

// --- Peer Visits Component ---
const PeerVisitsTool: React.FC<{
    visits: PeerVisit[];
    setVisits: React.Dispatch<React.SetStateAction<PeerVisit[]>>;
}> = ({ visits, setVisits }) => {
    const {t} = useLanguage();

    const handleUpdate = (index: number, field: keyof PeerVisit, value: string) => {
        const updated = [...visits];
        updated[index] = {...updated[index], [field]: value};
        setVisits(updated);

        // Add new row if the last one is being edited
        if (index === visits.length - 1 && Object.values(updated[index]).some(v => v !== '')) {
            addVisit();
        }
    };

    const addVisit = () => {
        setVisits(prev => [...prev, { id: `pv-${Date.now()}`, visitingTeacher: '', visitingSubject: '', visitingGrade: '', visitedTeacher: '', visitedSpecialization: '', visitedSubject: '', visitedGrade: '' }]);
    };
    
    const handleSave = () => {
        // Data is saved automatically via useLocalStorage, this is for user feedback
        alert('تم حفظ العمل');
    }


    // Initialize with one empty row if empty
    useState(() => {
        if(visits.length === 0) {
            addVisit();
        }
    });

    return (
         <div className="p-4 border rounded-lg space-y-4">
            <h3 className="text-xl font-bold text-primary">{t('peerVisits')}</h3>
            <div className="space-y-3">
            {visits.map((visit, index) => (
                 <div key={visit.id} className="p-3 border rounded-md grid grid-cols-2 md:grid-cols-4 gap-2">
                    <input value={visit.visitingTeacher} onChange={e => handleUpdate(index, 'visitingTeacher', e.target.value)} placeholder={t('visitingTeacher')} className="p-1 border rounded" />
                    <input value={visit.visitingSubject} onChange={e => handleUpdate(index, 'visitingSubject', e.target.value)} placeholder={t('visitingSubject')} className="p-1 border rounded" />
                    <input value={visit.visitingGrade} onChange={e => handleUpdate(index, 'visitingGrade', e.target.value)} placeholder={t('visitingGrade')} className="p-1 border rounded" />
                    <input value={visit.visitedTeacher} onChange={e => handleUpdate(index, 'visitedTeacher', e.target.value)} placeholder={t('visitedTeacher')} className="p-1 border rounded" />
                    <input value={visit.visitedSpecialization} onChange={e => handleUpdate(index, 'visitedSpecialization', e.target.value)} placeholder={t('visitedSpecialization')} className="p-1 border rounded" />
                    <input value={visit.visitedSubject} onChange={e => handleUpdate(index, 'visitedSubject', e.target.value)} placeholder={t('visitedSubject')} className="p-1 border rounded" />
                    <input value={visit.visitedGrade} onChange={e => handleUpdate(index, 'visitedGrade', e.target.value)} placeholder={t('visitedGrade')} className="p-1 border rounded" />
                 </div>
            ))}
            </div>
             <div className="flex flex-wrap justify-center gap-3 pt-4 border-t">
                <button onClick={handleSave} className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700">{t('saveWork')}</button>
                <button onClick={() => exportPeerVisits('pdf', visits.filter(v => v.visitingTeacher))} className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">{t('exportPdf')}</button>
                <button onClick={() => exportPeerVisits('whatsapp', visits.filter(v => v.visitingTeacher))} className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600">{t('sendToWhatsApp')}</button>
            </div>
         </div>
    );
};

// --- Delivery Records Component ---
const DeliveryRecordsTool: React.FC<{
    sheets: DeliverySheet[];
    setSheets: React.Dispatch<React.SetStateAction<DeliverySheet[]>>;
    allTeachers: Teacher[];
}> = ({ sheets, setSheets, allTeachers }) => {
    const {t} = useLanguage();
    const [activeSheetId, setActiveSheetId] = useState<string | null>(null);

    // Set active sheet to the first one if none is selected
    if (!activeSheetId && sheets.length > 0) {
        setActiveSheetId(sheets[0].id);
    }
    const activeSheet = sheets.find(s => s.id === activeSheetId);
    const activeSheetIndex = sheets.findIndex(s => s.id === activeSheetId);

    const handleUpdateRecord = (recordIndex: number, field: keyof DeliveryRecord, value: string) => {
        if (activeSheetIndex === -1) return;
        const newSheets = [...sheets];
        const newRecords = [...newSheets[activeSheetIndex].records];
        (newRecords[recordIndex] as any)[field] = value;
        newSheets[activeSheetIndex].records = newRecords;
        setSheets(newSheets);
    };

    const handleUpdateSheetName = (name: string) => {
        if (activeSheetIndex === -1) return;
        const newSheets = [...sheets];
        newSheets[activeSheetIndex].name = name;
        setSheets(newSheets);
    }
    
    const addNewSheet = () => {
        const newSheetName = prompt(t('sheetName')) || `كشف ${sheets.length + 1}`;
        const newSheet: DeliverySheet = {
            id: `ds-${Date.now()}`,
            name: newSheetName,
            records: allTeachers.map(teacher => ({
                id: `dr-${teacher.id}-${Date.now()}`,
                teacherName: teacher.name,
                subject: teacher.subjects || '',
                grade: teacher.gradesTaught || '',
                formCount: '',
                receiveDate: '',
                deliveryDate: '',
            }))
        };
        setSheets(prev => [...prev, newSheet]);
        setActiveSheetId(newSheet.id);
    }

    const handleSave = () => {
        alert('تم حفظ العمل');
    }
    
    return (
         <div className="p-4 border rounded-lg space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-4">
                <h3 className="text-xl font-bold text-primary">{t('deliveryRecords')}</h3>
                <div className="flex gap-2">
                   {sheets.map(sheet => (
                        <button key={sheet.id} onClick={() => setActiveSheetId(sheet.id)} className={`px-3 py-1 text-sm rounded ${activeSheetId === sheet.id ? 'bg-primary text-white' : 'bg-gray-200'}`}>
                           {sheet.name}
                        </button>
                   ))}
                </div>
                <button onClick={addNewSheet} className="px-4 py-2 bg-sky-500 text-white font-bold rounded-lg hover:bg-sky-600">+ {t('addNewSheet')}</button>
            </div>

            {activeSheet ? (
                <div>
                    <input value={activeSheet.name} onChange={e => handleUpdateSheetName(e.target.value)} placeholder={t('sheetName')} className="text-lg font-semibold p-2 border rounded w-full mb-4" />
                    <div className="space-y-3 max-h-[60vh] overflow-y-auto">
                        {activeSheet.records.map((record, index) => (
                            <div key={record.id} className="p-3 border rounded-md grid grid-cols-2 md:grid-cols-3 gap-2">
                                <input value={record.teacherName} onChange={e => handleUpdateRecord(index, 'teacherName', e.target.value)} placeholder={t('teacherName')} className="p-1 border rounded" />
                                <input value={record.subject} onChange={e => handleUpdateRecord(index, 'subject', e.target.value)} placeholder={t('subject')} className="p-1 border rounded" />
                                <input value={record.grade} onChange={e => handleUpdateRecord(index, 'grade', e.target.value)} placeholder={t('grade')} className="p-1 border rounded" />
                                <input value={record.formCount} onChange={e => handleUpdateRecord(index, 'formCount', e.target.value)} placeholder={t('formCount')} type="number" className="p-1 border rounded" />
                                <div><label className="text-xs">{t('receiveDate')}</label><input value={record.receiveDate} onChange={e => handleUpdateRecord(index, 'receiveDate', e.target.value)} type="date" className="p-1 border rounded w-full" /></div>
                                <div><label className="text-xs">{t('deliveryDate')}</label><input value={record.deliveryDate} onChange={e => handleUpdateRecord(index, 'deliveryDate', e.target.value)} type="date" className="p-1 border rounded w-full" /></div>
                            </div>
                        ))}
                    </div>
                    <div className="flex flex-wrap justify-center gap-3 pt-4 border-t">
                        <button onClick={handleSave} className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700">{t('saveWork')}</button>
                        <button onClick={() => exportDeliveryRecords('pdf', activeSheet.records.filter(r => r.teacherName), activeSheet.name)} className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">{t('exportPdf')}</button>
                        <button onClick={() => exportDeliveryRecords('whatsapp', activeSheet.records.filter(r => r.teacherName), activeSheet.name)} className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600">{t('sendToWhatsApp')}</button>
                    </div>
                </div>
            ) : <p>لا توجد كشوفات. قم بإنشاء كشف جديد للبدء.</p>}
         </div>
    );
};

// --- Main Component ---
interface SupervisoryToolsProps {
    meetings: Meeting[];
    saveMeeting: (meeting: Meeting) => void;
    peerVisits: PeerVisit[];
    setPeerVisits: React.Dispatch<React.SetStateAction<PeerVisit[]>>;
    deliverySheets: DeliverySheet[];
    setDeliverySheets: React.Dispatch<React.SetStateAction<DeliverySheet[]>>;
    allTeachers: Teacher[];
}

const SupervisoryTools: React.FC<SupervisoryToolsProps> = (props) => {
    const { t } = useLanguage();
    const [activeTool, setActiveTool] = useState<ToolView>('meeting');

    const getButtonClass = (tool: ToolView) => 
        `px-4 py-2 rounded-md font-semibold transition-colors ${activeTool === tool ? 'bg-primary text-white' : 'bg-gray-200 hover:bg-gray-300'}`;

    const renderTool = () => {
        switch(activeTool) {
            case 'meeting':
                return <MeetingMinutesTool meetings={props.meetings} saveMeeting={props.saveMeeting} />;
            case 'calendar':
                return <SchoolCalendarTool />;
            case 'peer_visit':
                return <PeerVisitsTool visits={props.peerVisits} setVisits={props.setPeerVisits} />;
            case 'delivery':
                return <DeliveryRecordsTool sheets={props.deliverySheets} setSheets={props.setDeliverySheets} allTeachers={props.allTeachers} />;
            default:
                return null;
        }
    };

    return (
        <div className="p-6 bg-white rounded-lg shadow-lg space-y-6">
            <h2 className="text-2xl font-bold text-center text-primary">{t('supervisoryTools')}</h2>
            
            <div className="flex flex-wrap justify-center gap-3 border-b pb-4">
                <button onClick={() => setActiveTool('meeting')} className={getButtonClass('meeting')}>{t('meetingMinutes')}</button>
                <button onClick={() => setActiveTool('calendar')} className={getButtonClass('calendar')}>{t('schoolCalendar')}</button>
                <button onClick={() => setActiveTool('peer_visit')} className={getButtonClass('peer_visit')}>{t('peerVisits')}</button>
                <button onClick={() => setActiveTool('delivery')} className={getButtonClass('delivery')}>{t('deliveryRecords')}</button>
            </div>

            <div>
                {renderTool()}
            </div>
        </div>
    );
};

export default SupervisoryTools;