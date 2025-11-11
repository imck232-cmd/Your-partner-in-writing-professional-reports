import React, { useState, useMemo } from 'react';
import { Task } from '../types';
import { useLanguage } from '../i18n/LanguageContext';
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { exportTasks } from '../lib/exportUtils';

interface TaskPlanProps {
    tasks: Task[];
    setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
}

type TaskFilter = 'all' | 'date' | 'day' | 'week' | 'month' | 'semester';


const TaskPlan: React.FC<TaskPlanProps> = ({ tasks, setTasks }) => {
    const { t } = useLanguage();
    const [planText, setPlanText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [filter, setFilter] = useState<TaskFilter>('all');
    const [offPlanTask, setOffPlanTask] = useState('');

    const handleConvertPlan = async () => {
        if (!planText.trim()) return;
        setIsLoading(true);
        setError('');

        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
            const prompt = `
                Analyze the following text which contains a list of tasks or a plan. Convert each distinct task into a JSON object with the following structure: { "description": "...", "type": "...", "dueDate": "..." }.
                - "description" should be the task description in Arabic.
                - "type" must be one of these exact Arabic values: 'يومية', 'أسبوعية', 'شهرية', 'فصلية'. Infer the most likely type from the context. Default to 'أسبوعية' if unsure.
                - "dueDate" should be in 'YYYY-MM-DD' format. Infer the date from the text if possible, otherwise leave it as an empty string.
                - Respond ONLY with a valid JSON array of these objects. Do not include any other text, explanations, or markdown formatting.
                
                The plan text is:
                ---
                ${planText}
                ---
            `;
            const response: GenerateContentResponse = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt,
            });
            const text = response.text;
            
            const jsonString = text.replace(/```json/g, '').replace(/```/g, '').trim();
            const parsedTasks = JSON.parse(jsonString);

            if (Array.isArray(parsedTasks)) {
                const newTasks: Task[] = parsedTasks.map(item => ({
                    id: `task-${Date.now()}-${Math.random()}`,
                    description: item.description || '',
                    type: item.type || 'أسبوعية',
                    dueDate: item.dueDate || '',
                    status: 'لم يتم',
                    completionPercentage: 0,
                }));
                setTasks(prev => [...prev, ...newTasks]);
                setPlanText('');
            } else {
                throw new Error("Invalid response format from AI.");
            }

        } catch (err) {
            console.error(err);
            setError('فشل في تحويل الخطة. يرجى المحاولة مرة أخرى أو التحقق من النص.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleUpdateTask = (updatedTask: Task) => {
        setTasks(prev => prev.map(task => task.id === updatedTask.id ? updatedTask : task));
    };

    const handleAddOffPlanTask = () => {
        if (!offPlanTask.trim()) return;
        const newTask: Task = {
            id: `task-${Date.now()}`,
            description: offPlanTask,
            type: 'أسبوعية',
            dueDate: new Date().toISOString().split('T')[0],
            status: 'لم يتم',
            completionPercentage: 0,
            isOffPlan: true,
        };
        setTasks(prev => [newTask, ...prev]);
        setOffPlanTask('');
    };
    
    const filteredTasks = useMemo(() => {
        // This is a simplified filter. A real implementation would be more complex.
        // For now, it just shows all tasks regardless of filter.
        return tasks.sort((a,b) => (a.dueDate || 'z').localeCompare(b.dueDate || 'z'));
    }, [tasks, filter]);

    return (
        <div className="p-6 bg-white rounded-lg shadow-lg space-y-6">
            <h2 className="text-2xl font-bold text-center text-primary">{t('taskPlan')}</h2>

            <div className="p-4 border rounded-lg space-y-3">
                <label htmlFor="planText" className="font-semibold">{t('pastePlanHere')}</label>
                <textarea
                    id="planText"
                    value={planText}
                    onChange={(e) => setPlanText(e.target.value)}
                    className="w-full p-2 border rounded h-32"
                    placeholder="مثال: مراجعة خطط المعلمين الأسبوعية كل يوم خميس..."
                />
                <button
                    onClick={handleConvertPlan}
                    disabled={isLoading}
                    className="px-6 py-2 bg-primary text-white font-bold rounded-lg hover:bg-opacity-90 transition-colors disabled:bg-gray-400"
                >
                    {isLoading ? t('generatingTasks') : t('convertPlanToTasks')}
                </button>
                {error && <p className="text-red-500">{error}</p>}
            </div>
            
            {/* Off-plan tasks */}
            <div className="p-4 border rounded-lg space-y-3">
                <label htmlFor="offPlanTask" className="font-semibold">{t('offPlanTasks')}</label>
                <div className="flex gap-2">
                    <input
                        id="offPlanTask"
                        value={offPlanTask}
                        onChange={(e) => setOffPlanTask(e.target.value)}
                        className="w-full p-2 border rounded"
                        placeholder={t('addNewTask')}
                    />
                    <button onClick={handleAddOffPlanTask} className="px-4 py-2 bg-sky-500 text-white rounded hover:bg-sky-600">{t('add')}</button>
                </div>
            </div>

            <div className="flex justify-between items-center border-t pt-4">
                 <h3 className="text-xl font-semibold text-primary">{t('allTasks')}</h3>
                 <select value={filter} onChange={e => setFilter(e.target.value as TaskFilter)} className="p-2 border rounded">
                    <option value="all">{t('allTasks')}</option>
                    {/* Add other filter options here */}
                 </select>
            </div>

            <div className="space-y-4 max-h-[60vh] overflow-y-auto p-2">
                {filteredTasks.map(task => (
                    <div key={task.id} className={`p-4 border-2 rounded-lg space-y-3 ${task.isOffPlan ? 'border-sky-300' : 'border-gray-200'}`}>
                       <textarea value={task.description} onChange={e => handleUpdateTask({...task, description: e.target.value})} placeholder="وصف المهمة" className="p-2 border rounded w-full text-lg font-semibold" />
                       <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                           <select value={task.status} onChange={e => handleUpdateTask({...task, status: e.target.value as any})} className="p-2 border rounded">
                               <option value="لم يتم">{t('taskNotDone')}</option>
                               <option value="تم التنفيذ">{t('taskDone')}</option>
                           </select>
                           <select value={task.completionPercentage} onChange={e => handleUpdateTask({...task, completionPercentage: parseInt(e.target.value)})} className="p-2 border rounded">
                               {[0, 25, 50, 75, 100].map(p => <option key={p} value={p}>{p}%</option>)}
                           </select>
                           <input type="date" value={task.postponedTo || ''} onChange={e => handleUpdateTask({...task, postponedTo: e.target.value})} className="p-2 border rounded" title={t('postponeTo')} />
                           <input type="text" value={task.notes || ''} onChange={e => handleUpdateTask({...task, notes: e.target.value})} placeholder={t('notes')} className="p-2 border rounded" />
                       </div>
                       <div className="flex justify-end">
                           <button onClick={() => setTasks(p => p.filter(t => t.id !== task.id))} className="text-xs text-red-500 hover:text-red-700">{t('delete')}</button>
                       </div>
                    </div>
                ))}
            </div>
            
            <div className="flex flex-wrap justify-center gap-3 pt-4 border-t">
                <button onClick={() => exportTasks('txt', filteredTasks)} className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-800">{t('exportTxt')}</button>
                <button onClick={() => exportTasks('pdf', filteredTasks)} className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">{t('exportPdf')}</button>
                <button onClick={() => exportTasks('excel', filteredTasks)} className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700">{t('exportExcel')}</button>
                <button onClick={() => exportTasks('whatsapp', filteredTasks)} className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600">{t('sendToWhatsApp')}</button>
            </div>
        </div>
    );
};

export default TaskPlan;
