import { Report, GeneralEvaluationReport, ClassSessionEvaluationReport, Teacher, SpecialReport, Task, PeerVisit, DeliveryRecord, Meeting } from '../types';

declare const jspdf: any;
declare const XLSX: any;

// --- UTILITY FUNCTIONS ---
const getScorePercentage = (score: number, maxScore: number = 4) => {
    if (maxScore === 0) return 0;
    return (score / maxScore) * 100;
};

const setupPdfDoc = () => {
    const { jsPDF } = jspdf;
    const doc = new jsPDF();
    // This is a base64 encoded Amiri font. You can generate this from a .ttf file.
    // This step is crucial for Arabic support in jsPDF.
    doc.addFont('https://fonts.gstatic.com/s/amiri/v25/J7aRnpd8CGxBHqU2sQ.woff2', 'Amiri', 'normal');
    doc.setFont('Amiri');
    return doc;
};


const addBorderToPdf = (doc: any) => {
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setDrawColor(22, 120, 109); // Primary color
        doc.setLineWidth(0.5);
        doc.rect(5, 5, doc.internal.pageSize.width - 10, doc.internal.pageSize.height - 10);
    }
};

const getTableStyles = () => ({ font: 'Amiri', halign: 'right', cellPadding: 2, margin: { right: 10, left: 10 } });
const getHeadStyles = () => ({ halign: 'right', fillColor: [22, 120, 109], textColor: 255 });

const SEPARATOR = '\n\n━━━━━━━━━━ ✨ ━━━━━━━━━━\n\n';

// --- TEACHER REPORT EXPORT ---

export const calculateReportPercentage = (report: Report): number => {
    let allScores: number[] = [];
    let maxScorePerItem = 4;

    if (report.evaluationType === 'general' || report.evaluationType === 'special') {
        allScores = (report as GeneralEvaluationReport | SpecialReport).criteria.map(c => c.score);
    } else if (report.evaluationType === 'class_session') {
        allScores = (report as ClassSessionEvaluationReport).criterionGroups.flatMap(g => g.criteria).map(c => c.score);
    }
    
    if (allScores.length === 0) return 0;
    const totalScore = allScores.reduce((sum, score) => sum + score, 0);
    const maxPossibleScore = allScores.length * maxScorePerItem;
    if (maxPossibleScore === 0) return 0;
    return (totalScore / maxPossibleScore) * 100;
};

const generateTextContent = (report: Report, teacher: Teacher): string => {
    let content = `*👤 تقرير لـ:* ${teacher.name}\n`;
    content += `*📅 تاريخ:* ${new Date(report.date).toLocaleDateString()}\n`;
    content += `*🏫 المدرسة:* ${report.school}\n`;
    if (report.supervisorName) content += `*🧑‍🏫 المشرف:* ${report.supervisorName}\n`;
    if (report.semester) content += `*🗓️ الفصل الدراسي:* ${report.semester}\n`;
    content += `*📖 المادة:* ${report.subject}\n*👨‍🏫 الصفوف:* ${report.grades}\n`;

    if (report.evaluationType === 'general' || report.evaluationType === 'special') {
        const r = report as GeneralEvaluationReport | SpecialReport;
        const title = report.evaluationType === 'general' ? 'تقييم عام' : `تقرير خاص: ${report.templateName}`;
        content += `${SEPARATOR}--- *${title}* ---\n\n`;
        r.criteria.forEach(c => {
            content += `- 📋 *${c.label}:* ${c.score} / 4 (⭐ ${getScorePercentage(c.score, 4).toFixed(0)}%)\n`;
        });
        content += `\n*📊 النسبة المئوية النهائية:* ${calculateReportPercentage(r).toFixed(2)}%\n`;

        if (report.evaluationType === 'general') {
            content += `${SEPARATOR}*💡 أهم الاستراتيجيات المنفذة:*\n${report.strategies}\n`;
            content += `\n*🔧 أهم الوسائل المستخدمة:*\n${report.tools}\n`;
            content += `\n*💻 أهم البرامج المنفذة:*\n${report.programs}\n`;
        }

    } else if (report.evaluationType === 'class_session') {
        const r = report as ClassSessionEvaluationReport;
        content += `${SEPARATOR}--- *تقييم حصة دراسية (${r.subType})* ---\n\n`;
        content += `*🔎 نوع الزيارة:* ${r.visitType}\n`;
        content += `*🏫 الصف:* ${r.class} / ${r.section}\n`;
        content += `*📘 عنوان الدرس:* ${r.lessonName}\n`;

        r.criterionGroups.forEach(group => {
            content += `\n*📌 ${group.title}:*\n`;
            group.criteria.forEach(c => {
                content += `  - ${c.label}: ${c.score} / 4 (⭐ ${getScorePercentage(c.score, 4).toFixed(0)}%)\n`;
            });
        });
        content += `\n*📊 النسبة المئوية النهائية:* ${calculateReportPercentage(r).toFixed(2)}%\n`;
        content += `${SEPARATOR}*👍 الإيجابيات:*\n${r.positives}\n`;
        content += `\n*📝 ملاحظات للتحسين:*\n${r.notesForImprovement}\n`;
        content += `\n*🎯 التوصيات:*\n${r.recommendations}\n`;
        content += `\n*✍️ تعليق الموظف:*\n${r.employeeComment}\n`;
    }

    return content;
};

export const exportToTxt = (report: Report, teacher: Teacher) => {
    const content = generateTextContent(report, teacher).replace(/\*/g, '').replace(/[👤📅🏫📖👨‍🏫🏢💡🔧💻🧑‍🏫🗓️🔎📘📌📊👍📝🎯✍️]/g, ''); // Remove markdown and icons for TXT
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `report_${teacher.name}_${report.date}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

const generatePdfForReport = (doc: any, report: Report, teacher: Teacher, startY: number) => {
    let y = startY;
    const writeRtl = (text: string, yPos: number) => doc.text(text, 200, yPos, { align: 'right' });

    writeRtl(`تقرير لـ: ${teacher.name}`, y); y += 7;
    writeRtl(`تاريخ: ${new Date(report.date).toLocaleDateString()}`, y); y += 7;
    writeRtl(`المدرسة: ${report.school} | المادة: ${report.subject} | الصفوف: ${report.grades}`, y); y+= 10;
    
    if (report.evaluationType === 'general' || report.evaluationType === 'special') {
        const r = report as GeneralEvaluationReport | SpecialReport;
        const title = report.evaluationType === 'general' ? 'تقييم عام' : `تقرير خاص: ${report.templateName}`;
        writeRtl(title, y); y += 7;

        doc.autoTable({
            startY: y,
            head: [['النسبة', 'الدرجة', 'المعيار']],
            body: r.criteria.map(c => [`%${getScorePercentage(c.score, 4).toFixed(0)}`, c.score, c.label]),
            styles: getTableStyles(), headStyles: getHeadStyles()
        });
        y = doc.lastAutoTable.finalY + 10;
        writeRtl(`النسبة النهائية: ${calculateReportPercentage(r).toFixed(2)}%`, y); y+=10;
        if(report.evaluationType === 'general'){
            doc.text(`أهم الاستراتيجيات المنفذة: ${report.strategies}`, 200, y, { align: 'right', maxWidth: 180 }); y += 15;
            doc.text(`أهم الوسائل المستخدمة: ${report.tools}`, 200, y, { align: 'right', maxWidth: 180 }); y += 15;
            doc.text(`أهم البرامج المنفذة: ${report.programs}`, 200, y, { align: 'right', maxWidth: 180 }); y += 10;
        }

    } else if (report.evaluationType === 'class_session') {
        const r = report as ClassSessionEvaluationReport;
        r.criterionGroups.forEach(group => {
            doc.autoTable({
                startY: y,
                head: [[group.title]],
                body: group.criteria.map(c => [c.label, c.score]),
                styles: getTableStyles(), headStyles: {...getHeadStyles(), fillColor: [75, 85, 99]},
                didParseCell: (data:any) => { data.cell.styles.halign = data.column.index === 1 ? 'center' : 'right' }
            });
            y = doc.lastAutoTable.finalY + 5;
        });
        y+=5;
        writeRtl(`النسبة النهائية: ${calculateReportPercentage(r).toFixed(2)}%`, y); y+=10;
        doc.text(`الإيجابيات: ${r.positives}`, 200, y, { align: 'right', maxWidth: 180 }); y += 15;
        doc.text(`ملاحظات للتحسين: ${r.notesForImprovement}`, 200, y, { align: 'right', maxWidth: 180 }); y += 15;
    }
    return y;
};


export const exportToPdf = (report: Report, teacher: Teacher) => {
    const doc = setupPdfDoc();
    generatePdfForReport(doc, report, teacher, 20);
    addBorderToPdf(doc);
    doc.save(`report_${teacher.name}_${report.date}.pdf`);
};

export const exportToExcel = (report: Report, teacher: Teacher) => {
    const data: any[] = [];
    data.push(["المعلم", teacher.name]);
    data.push(["التاريخ", new Date(report.date).toLocaleDateString()]);
    data.push(["المدرسة", report.school]);
    if(report.supervisorName) data.push(["المشرف", report.supervisorName]);
    if(report.semester) data.push(["الفصل الدراسي", report.semester]);
    data.push(["المادة", report.subject]);
    data.push(["الصفوف", report.grades]);
    data.push([]); // Spacer

    if (report.evaluationType === 'general') {
        const r = report as GeneralEvaluationReport;
        data.push(["نوع التقييم", "تقييم عام"]);
        data.push([]);
        data.push(["المعيار", "الدرجة", "النسبة"]);
        r.criteria.forEach(c => {
            data.push([c.label, c.score, `${getScorePercentage(c.score, 4).toFixed(0)}%`]);
        });
        data.push([]);
        data.push(["النسبة النهائية", `${calculateReportPercentage(r).toFixed(2)}%`]);
        data.push([]);
        data.push(["الاستراتيجيات", r.strategies]);
        data.push(["الوسائل", r.tools]);
        data.push(["البرامج", r.programs]);
        data.push(["المصادر", r.sources]);
    } else if (report.evaluationType === 'class_session') {
        const r = report as ClassSessionEvaluationReport;
        data.push(["نوع التقييم", `تقييم حصة دراسية (${r.subType})`]);
        data.push(["نوع الزيارة", r.visitType], ["الصف", `${r.class} / ${r.section}`], ["عنوان الدرس", r.lessonName]);
        data.push([]);
         r.criterionGroups.forEach(group => {
            data.push([group.title, "الدرجة"]);
            group.criteria.forEach(c => {
                data.push([`  - ${c.label}`, c.score]);
            });
        });
        data.push([]);
        data.push(["النسبة النهائية", `${calculateReportPercentage(r).toFixed(2)}%`]);
        data.push([]);
        data.push(["الاستراتيجيات", r.strategies]);
        data.push(["الوسائل", r.tools]);
        data.push(["المصادر", r.sources]);
        data.push(["البرامج", r.programs]);
        data.push([]);
        data.push(["الإيجابيات", r.positives]);
        data.push(["ملاحظات للتحسين", r.notesForImprovement]);
        data.push(["التوصيات", r.recommendations]);
        data.push(["تعليق الموظف", r.employeeComment]);
    } else if (report.evaluationType === 'special') {
        const r = report as SpecialReport;
        data.push(["نوع التقييم", `تقرير خاص: ${r.templateName}`]);
        data.push([]);
        data.push(["المعيار", "الدرجة", "النسبة"]);
        r.criteria.forEach(c => {
            data.push([c.label, c.score, `${getScorePercentage(c.score, 4).toFixed(0)}%`]);
        });
        data.push([]);
        data.push(["النسبة النهائية", `${calculateReportPercentage(r).toFixed(2)}%`]);
    }


    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Report");
    XLSX.writeFile(wb, `report_${teacher.name}_${report.date}.xlsx`);
};


export const sendToWhatsApp = (report: Report, teacher: Teacher) => {
    const content = generateTextContent(report, teacher);
    const phone = teacher.phoneNumber ? teacher.phoneNumber.replace(/[^0-9]/g, '') : '';
    let whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(content)}`;
    if (phone) {
      whatsappUrl = `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(content)}`;
    }
    window.open(whatsappUrl, '_blank');
};

// --- AGGREGATED REPORTS EXPORT ---

const generateAggregatedText = (reports: Report[], teachers: Teacher[]): string => {
    const teacherMap = new Map(teachers.map(t => [t.id, t]));
    let fullContent = "--- تقارير مجمعة ---\n\n";
    reports.forEach(report => {
        const teacher = teacherMap.get(report.teacherId);
        if (teacher) {
            fullContent += generateTextContent(report, teacher).replace(/\*/g, '').replace(/[👤📅🏫📖👨‍🏫🏢💡🔧💻🧑‍🏫🗓️🔎📘📌📊👍📝🎯✍️]/g, '');
            fullContent += "\n================================\n\n";
        }
    });
    return fullContent;
};

export const exportAggregatedToTxt = (reports: Report[], teachers: Teacher[]) => {
    const content = generateAggregatedText(reports, teachers);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `aggregated_reports_${new Date().toISOString().split('T')[0]}.txt`;
    link.click();
};

export const exportAggregatedToPdf = (reports: Report[], teachers: Teacher[]) => {
    const doc = setupPdfDoc();
    const teacherMap = new Map(teachers.map(t => [t.id, t]));
    let y = 20;

    reports.forEach((report, index) => {
        const teacher = teacherMap.get(report.teacherId);
        if (teacher) {
            if (index > 0) doc.addPage();
            y = 20;
            y = generatePdfForReport(doc, report, teacher, y);
        }
    });
    addBorderToPdf(doc);
    doc.save(`aggregated_reports_${new Date().toISOString().split('T')[0]}.pdf`);
};

export const exportAggregatedToExcel = (reports: Report[], teachers: Teacher[]) => {
    const teacherMap = new Map(teachers.map(t => [t.id, t.name]));
    const data = reports.map(r => {
        let type = '';
        if (r.evaluationType === 'general') type = 'عام';
        else if (r.evaluationType === 'class_session') type = 'حصة دراسية';
        else if (r.evaluationType === 'special') type = r.templateName;

        return {
            "المعلم": teacherMap.get(r.teacherId) || 'غير معروف',
            "التاريخ": new Date(r.date).toLocaleDateString(),
            "المدرسة": r.school,
            "نوع التقييم": type,
            "النسبة المئوية": calculateReportPercentage(r).toFixed(2) + '%'
        };
    });
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Aggregated Reports");
    XLSX.writeFile(wb, `aggregated_reports_${new Date().toISOString().split('T')[0]}.xlsx`);
};

export const sendAggregatedToWhatsApp = (reports: Report[], teachers: Teacher[]) => {
    const content = generateAggregatedText(reports, teachers);
    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(content)}`;
    window.open(whatsappUrl, '_blank');
};


// --- NEW: TASK PLAN EXPORT ---

const generateTasksText = (tasks: Task[]): string => {
    let content = `*📋 تقرير خطة المهام*\n`;
    content += `*تاريخ:* ${new Date().toLocaleDateString()}\n`;
    content += SEPARATOR;
    tasks.forEach(task => {
        content += `*📝 المهمة:* ${task.description}\n`;
        content += `*🏷️ النوع:* ${task.type}\n`;
        content += `*📅 تاريخ الاستحقاق:* ${task.dueDate || 'غير محدد'}\n`;
        content += `*📊 الحالة:* ${task.status} (${task.completionPercentage}%)\n`;
        if (task.notes) content += `*💬 ملاحظات:* ${task.notes}\n`;
        if (task.isOffPlan) content += `*✨ (عمل خارج الخطة)*\n`;
        content += `-----------------\n`;
    });
    return content;
};

export const exportTasks = (format: 'txt' | 'pdf' | 'excel' | 'whatsapp', tasks: Task[]) => {
    const filename = `task_plan_${new Date().toISOString().split('T')[0]}`;
    const textContent = generateTasksText(tasks);
    
    if (format === 'txt') {
        const blob = new Blob([textContent.replace(/\*/g, '')], { type: 'text/plain;charset=utf-8' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `${filename}.txt`;
        link.click();
    } else if (format === 'whatsapp') {
        window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(textContent)}`, '_blank');
    } else if (format === 'pdf') {
        const doc = setupPdfDoc();
        doc.text('تقرير خطة المهام', 200, 20, { align: 'right' });
        doc.autoTable({
            startY: 30,
            head: [['ملاحظات', 'نسبة الإنجاز', 'الحالة', 'التاريخ', 'النوع', 'المهمة']],
            body: tasks.map(t => [t.notes || '', `%${t.completionPercentage}`, t.status, t.dueDate, t.type, t.description]),
            styles: getTableStyles(), headStyles: getHeadStyles(),
        });
        addBorderToPdf(doc);
        doc.save(`${filename}.pdf`);
    } else if (format === 'excel') {
        const data = tasks.map(t => ({
            'المهمة': t.description,
            'النوع': t.type,
            'تاريخ الاستحقاق': t.dueDate,
            'الحالة': t.status,
            'نسبة الإنجاز': t.completionPercentage,
            'ملاحظات': t.notes,
            'خارج الخطة': t.isOffPlan ? 'نعم' : 'لا'
        }));
        const ws = XLSX.utils.json_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Task Plan");
        XLSX.writeFile(wb, `${filename}.xlsx`);
    }
};


// --- NEW: MEETING MINUTES EXPORT ---
export const exportMeeting = (format: 'txt' | 'pdf' | 'excel' | 'whatsapp', meeting: Meeting) => {
    const filename = `meeting_${meeting.date}`;
    let textContent = `*📋 محضر اجتماع*\n`;
    textContent += `*تاريخ:* ${meeting.date} | *الوقت:* ${meeting.time}\n`;
    textContent += `*المجتمع بهم:* ${meeting.subject}\n`;
    textContent += SEPARATOR;
    textContent += "*المخرجات:*\n";
    meeting.outcomes.forEach(o => {
        textContent += `- ${o.outcome} (المنفذ: ${o.assignee}, الموعد: ${o.deadline}, الحالة: ${o.status} ${o.completionPercentage}%)\n`;
    });
    textContent += SEPARATOR;
    textContent += `*الحضور:*\n${meeting.attendees}\n`;

    if (format === 'txt') { /* ... */ }
    else if (format === 'whatsapp') { window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(textContent)}`, '_blank'); }
    else if (format === 'pdf') {
        const doc = setupPdfDoc();
        let y = 20;
        doc.text('محضر اجتماع', 200, y, { align: 'right' }); y += 10;
        doc.text(`التاريخ: ${meeting.date} | الوقت: ${meeting.time}`, 200, y, { align: 'right' }); y += 7;
        doc.text(`المجتمع بهم: ${meeting.subject}`, 200, y, { align: 'right' }); y += 10;
        doc.autoTable({
            startY: y,
            head: [['النسبة', 'الحالة', 'الموعد', 'المنفذ', 'المخرج']],
            body: meeting.outcomes.map(o => [`%${o.completionPercentage}`, o.status, o.deadline, o.assignee, o.outcome]),
            styles: getTableStyles(), headStyles: getHeadStyles()
        });
        y = doc.lastAutoTable.finalY + 10;
        doc.text('الحضور:', 200, y, { align: 'right' }); y += 7;
        doc.text(meeting.attendees, 200, y, { align: 'right', maxWidth: 180 }); y += 15;
        doc.text('التوقيعات:', 200, y, { align: 'right' }); y += 7;
        Object.entries(meeting.signatures).forEach(([name, sig]) => {
             doc.text(`${name}: ${sig}`, 200, y, { align: 'right', maxWidth: 180 }); y += 7;
        })

        addBorderToPdf(doc);
        doc.save(`${filename}.pdf`);
    } else if (format === 'excel') { /* ... */ }
}


// --- NEW: PEER VISITS EXPORT ---
export const exportPeerVisits = (format: 'txt' | 'pdf' | 'excel' | 'whatsapp', visits: PeerVisit[]) => {
    const filename = `peer_visits_${new Date().toISOString().split('T')[0]}`;
    let textContent = `*🤝 تقرير الزيارات التبادلية*\n${SEPARATOR}`;
    visits.forEach(v => {
        textContent += `*المعلم الزائر:* ${v.visitingTeacher} (${v.visitingSubject} - ${v.visitingGrade})\n`;
        textContent += `*المعلم المزور:* ${v.visitedTeacher} (${v.visitedSubject} - ${v.visitedGrade})\n`;
        textContent += `-----------------\n`;
    });
    
    if (format === 'txt') { /* similar to tasks */ }
    else if (format === 'whatsapp') {  window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(textContent)}`, '_blank'); }
    else if (format === 'pdf') {
        const doc = setupPdfDoc();
        doc.text('تقرير الزيارات التبادلية', 200, 20, { align: 'right' });
        doc.autoTable({
            startY: 30,
            head: [['صف المزور', 'مادة المزور', 'المعلم المزور', 'صف الزائر', 'مادة الزائر', 'المعلم الزائر']],
            body: visits.map(v => [v.visitedGrade, v.visitedSubject, v.visitedTeacher, v.visitingGrade, v.visitingSubject, v.visitingTeacher]),
            styles: getTableStyles(), headStyles: getHeadStyles(),
        });
        addBorderToPdf(doc);
        doc.save(`${filename}.pdf`);
    } else if (format === 'excel') { /* similar to tasks */ }
};


// --- NEW: DELIVERY RECORDS EXPORT ---
export const exportDeliveryRecords = (format: 'txt' | 'pdf' | 'excel' | 'whatsapp', records: DeliveryRecord[], sheetName: string) => {
    const filename = `${sheetName}_${new Date().toISOString().split('T')[0]}`;
    let textContent = `*📦 تقرير كشف: ${sheetName}*\n${SEPARATOR}`;
    records.forEach(r => {
        textContent += `*المعلم:* ${r.teacherName}\n*المادة:* ${r.subject} - ${r.grade}\n`;
        textContent += `*العدد:* ${r.formCount}\n*ت. الاستلام:* ${r.receiveDate}\n*ت. التسليم:* ${r.deliveryDate}\n`;
        textContent += `-----------------\n`;
    });
    
    if (format === 'txt') { /* ... */ }
    else if (format === 'whatsapp') { window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(textContent)}`, '_blank'); }
    else if (format === 'pdf') {
         const doc = setupPdfDoc();
        doc.text(`تقرير كشف: ${sheetName}`, 200, 20, { align: 'right' });
        doc.autoTable({
            startY: 30,
            head: [['ت. التسليم', 'ت. الاستلام', 'العدد', 'المادة', 'الصف', 'المعلم']],
            body: records.map(r => [r.deliveryDate, r.receiveDate, r.formCount, r.subject, r.grade, r.teacherName]),
            styles: getTableStyles(), headStyles: getHeadStyles(),
        });
        addBorderToPdf(doc);
        doc.save(`${filename}.pdf`);
    } else if (format === 'excel') { /* ... */ }
};