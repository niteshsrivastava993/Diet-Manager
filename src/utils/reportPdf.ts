import { jsPDF } from 'jspdf';
import { WeeklyReport } from '../types';

interface PdfOptions {
  userName?: string;
  userEmail?: string;
}

/**
 * Formats a weekday abbreviation from a YYYY-MM-DD date string safely.
 */
function getWeekdayName(dateStr: string): string {
  try {
    const d = new Date(dateStr + 'T12:00:00Z');
    return d.toLocaleDateString('en-US', { weekday: 'short' });
  } catch {
    return dateStr;
  }
}

/**
 * Formats a number with comma separation, falling back to 0 if invalid.
 */
function formatNumber(num: number | null | undefined): string {
  if (num === null || num === undefined || isNaN(Number(num))) {
    return '0';
  }
  return Number(num).toLocaleString('en-US');
}

/**
 * Generates and downloads the Diet Manager Weekly Health Summary PDF.
 * Uses exact values from the weekly report, guarding against null/undefined/NaN.
 */
export function generateWeeklyReportPdf(
  report: WeeklyReport,
  options: PdfOptions = {}
): void {
  if (!report) {
    throw new Error('No weekly report data provided for PDF generation');
  }

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 14;
  const contentWidth = pageWidth - margin * 2; // 182mm
  let y = margin;

  // Colors
  const clayTerracotta: [number, number, number] = [220, 162, 120];
  const darkBrown: [number, number, number] = [56, 38, 26];
  const mutedBrown: [number, number, number] = [107, 82, 64];
  const sageGreen: [number, number, number] = [74, 91, 46];
  const cardBg: [number, number, number] = [247, 243, 227];
  const lightDivider: [number, number, number] = [232, 223, 197];
  const white: [number, number, number] = [255, 255, 255];

  const checkPageBreak = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - 15) {
      doc.addPage();
      y = margin;
      renderHeaderMini();
    }
  };

  const renderHeaderMini = () => {
    doc.setFillColor(...clayTerracotta);
    doc.rect(margin, y, contentWidth, 3, 'F');
    y += 7;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...mutedBrown);
    doc.text(`DIET MANAGER — WEEKLY HEALTH SUMMARY (Cont.)`, margin, y);
    doc.text(`${report.period.startDate} to ${report.period.endDate}`, pageWidth - margin, y, { align: 'right' });
    y += 5;
    doc.setDrawColor(...lightDivider);
    doc.setLineWidth(0.3);
    doc.line(margin, y, pageWidth - margin, y);
    y += 6;
  };

  // 1. TOP BANNER & HEADER
  doc.setFillColor(...cardBg);
  doc.roundedRect(margin, y, contentWidth, 30, 3, 3, 'F');

  doc.setFillColor(...clayTerracotta);
  doc.roundedRect(margin + 4, y + 4, 10, 10, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...white);
  doc.text('D', margin + 7.2, y + 11);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(...darkBrown);
  doc.text('DIET MANAGER', margin + 18, y + 10);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...sageGreen);
  doc.text('WEEKLY HEALTH & NUTRITION SUMMARY', margin + 18, y + 15);

  const userName = options.userName || 'Diet Manager Member';
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...darkBrown);
  doc.text(`User: ${userName}`, pageWidth - margin - 6, y + 10, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...mutedBrown);
  doc.text(
    `Period: ${report.period.startDate} to ${report.period.endDate}`,
    pageWidth - margin - 6,
    y + 15,
    { align: 'right' }
  );

  const generatedDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  doc.text(`Generated: ${generatedDate}`, pageWidth - margin - 6, y + 20, { align: 'right' });

  y += 35;

  // 2. EXECUTIVE METRICS CARDS (5 key indicators in a row)
  const cardCount = 5;
  const cardGap = 2.5;
  const singleCardWidth = (contentWidth - cardGap * (cardCount - 1)) / cardCount;
  const cardHeight = 22;

  const summaryCards = [
    {
      title: 'CONSISTENCY',
      value: `${report.consistency?.score ?? 0}%`,
      sub: `${report.consistency?.explanation || 'Overall rating'}`,
    },
    {
      title: 'AVG CALORIES',
      value: `${formatNumber(report.summary?.averageCalories)} kcal`,
      sub: `Target: ${formatNumber(report.calories?.averageTarget)} kcal`,
    },
    {
      title: 'AVG WATER',
      value: `${formatNumber(report.summary?.averageWaterMl)} ml`,
      sub: `${report.water?.averagePercentage ?? 0}% target reached`,
    },
    {
      title: 'EXERCISE',
      value: `${formatNumber(report.exercise?.totalDuration)} min`,
      sub: `${formatNumber(report.summary?.caloriesBurned)} kcal burned`,
    },
    {
      title: 'WEIGHT CHANGE',
      value:
        report.weight?.change !== null && report.weight?.change !== undefined
          ? `${report.weight.change > 0 ? '+' : ''}${report.weight.change} kg`
          : '0 kg',
      sub: report.weight?.latestWeight
        ? `Current: ${report.weight.latestWeight} kg`
        : 'No weight logged',
    },
  ];

  summaryCards.forEach((card, index) => {
    const cardX = margin + index * (singleCardWidth + cardGap);
    doc.setFillColor(...cardBg);
    doc.setDrawColor(...lightDivider);
    doc.setLineWidth(0.2);
    doc.roundedRect(cardX, y, singleCardWidth, cardHeight, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...mutedBrown);
    doc.text(card.title, cardX + 3, y + 5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...darkBrown);
    doc.text(card.value, cardX + 3, y + 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.setTextColor(...sageGreen);
    const splitSub = doc.splitTextToSize(card.sub, singleCardWidth - 6);
    doc.text(splitSub[0] || '', cardX + 3, y + 18);
  });

  y += cardHeight + 7;

  // 3. 7-DAY DAILY LOGS TABLE
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...darkBrown);
  doc.text('7-DAY CHRONOLOGICAL LOGS & PERFORMANCE', margin, y);
  y += 4;

  const tableHeaders = [
    { name: 'Date', width: 22 },
    { name: 'Day', width: 14 },
    { name: 'Calories Consumed (Target)', width: 44 },
    { name: 'Hydration (Target / %)', width: 40 },
    { name: 'Exercise (Duration / Burn)', width: 42 },
    { name: 'Score', width: 20 },
  ];

  // Header row
  doc.setFillColor(...clayTerracotta);
  doc.rect(margin, y, contentWidth, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...white);

  let currentX = margin;
  tableHeaders.forEach((th) => {
    doc.text(th.name, currentX + 2, y + 4.8);
    currentX += th.width;
  });
  y += 7;

  // Render 7 daily rows
  const dates = report.period?.dates || [];
  const calorieMap = new Map((report.calories?.daily || []).map((d) => [d.date, d]));
  const waterMap = new Map((report.water?.daily || []).map((d) => [d.date, d]));
  const exerciseMap = new Map((report.exercise?.daily || []).map((d) => [d.date, d]));
  const consistencyMap = new Map((report.consistency?.daily || []).map((d) => [d.date, d]));

  dates.forEach((dateStr, rowIndex) => {
    checkPageBreak(8);

    const isEven = rowIndex % 2 === 0;
    doc.setFillColor(isEven ? 255 : 249, isEven ? 255 : 247, isEven ? 255 : 239);
    doc.rect(margin, y, contentWidth, 6.5, 'F');
    doc.setDrawColor(...lightDivider);
    doc.setLineWidth(0.1);
    doc.line(margin, y + 6.5, pageWidth - margin, y + 6.5);

    const calData = calorieMap.get(dateStr);
    const waterData = waterMap.get(dateStr);
    const exData = exerciseMap.get(dateStr);
    const consData = consistencyMap.get(dateStr);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...darkBrown);

    let colX = margin;

    // Col 1: Date
    doc.text(dateStr, colX + 2, y + 4.5);
    colX += tableHeaders[0].width;

    // Col 2: Weekday
    doc.text(getWeekdayName(dateStr), colX + 2, y + 4.5);
    colX += tableHeaders[1].width;

    // Col 3: Calories
    const cConsumed = calData?.caloriesConsumed ?? 0;
    const cTarget = calData?.dailyCalorieTarget ?? 0;
    const mealsLogged = calData?.mealCount ?? 0;
    const calText = `${formatNumber(cConsumed)} / ${formatNumber(cTarget)} kcal (${mealsLogged} meals)`;
    doc.text(calText, colX + 2, y + 4.5);
    colX += tableHeaders[2].width;

    // Col 4: Water
    const wConsumed = waterData?.totalWaterMl ?? 0;
    const wTarget = waterData?.waterTargetMl ?? 0;
    const wPct = waterData?.hydrationPercentage ?? 0;
    const waterText = `${formatNumber(wConsumed)} / ${formatNumber(wTarget)} ml (${wPct}%)`;
    doc.text(waterText, colX + 2, y + 4.5);
    colX += tableHeaders[3].width;

    // Col 5: Exercise
    const exBurned = exData?.caloriesBurned ?? 0;
    const exMins = exData?.durationMinutes ?? 0;
    const exSessions = exData?.sessionCount ?? 0;
    const exText = `${exMins} min / ${formatNumber(exBurned)} kcal (${exSessions} ses)`;
    doc.text(exText, colX + 2, y + 4.5);
    colX += tableHeaders[4].width;

    // Col 6: Consistency
    const dScore = consData?.dayScore ?? 0;
    doc.setFont('helvetica', 'bold');
    doc.text(`${dScore}/3 pts`, colX + 2, y + 4.5);

    y += 6.5;
  });

  y += 7;

  // 4. DETAILED CATEGORY DEEP DIVES (2 columns x 2 rows)
  checkPageBreak(75);

  const colWidth = (contentWidth - 6) / 2; // 88mm

  // Box 1: Nutrition & Calories
  const boxHeight = 36;
  const leftColX = margin;
  const rightColX = margin + colWidth + 6;

  // Box 1: Calorie Summary
  doc.setFillColor(...cardBg);
  doc.setDrawColor(...lightDivider);
  doc.setLineWidth(0.2);
  doc.roundedRect(leftColX, y, colWidth, boxHeight, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...darkBrown);
  doc.text('Nutrition & Calorie Performance', leftColX + 4, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...mutedBrown);
  doc.text(`Total Weekly Intake: ${formatNumber(report.calories?.total)} kcal`, leftColX + 4, y + 12);
  doc.text(`Daily Average: ${formatNumber(report.calories?.average)} kcal / day`, leftColX + 4, y + 17);
  doc.text(`Target Calorie Goal: ${formatNumber(report.calories?.averageTarget)} kcal / day`, leftColX + 4, y + 22);

  const highDay = report.calories?.highestDay
    ? `${report.calories.highestDay.date} (${formatNumber(report.calories.highestDay.calories)} kcal)`
    : 'No data recorded';
  const lowDay = report.calories?.lowestDay
    ? `${report.calories.lowestDay.date} (${formatNumber(report.calories.lowestDay.calories)} kcal)`
    : 'No data recorded';
  doc.text(`Peak Day: ${highDay}`, leftColX + 4, y + 27);
  doc.text(`Lowest Day: ${lowDay}`, leftColX + 4, y + 32);

  // Box 2: Hydration Summary
  doc.setFillColor(...cardBg);
  doc.setDrawColor(...lightDivider);
  doc.roundedRect(rightColX, y, colWidth, boxHeight, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...darkBrown);
  doc.text('Hydration Tracking', rightColX + 4, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...mutedBrown);
  doc.text(`Total Water Intake: ${formatNumber(report.water?.totalMl)} ml`, rightColX + 4, y + 12);
  doc.text(`Daily Average: ${formatNumber(report.water?.averageMl)} ml / day`, rightColX + 4, y + 17);
  doc.text(`Adherence Target: ${report.water?.averagePercentage ?? 0}% achieved`, rightColX + 4, y + 22);

  const bestWater = report.water?.bestDay
    ? `${report.water.bestDay.date} (${formatNumber(report.water.bestDay.totalWaterMl)} ml, ${report.water.bestDay.percentage}%)`
    : 'No data recorded';
  doc.text(`Best Hydration Day: ${bestWater}`, rightColX + 4, y + 27);
  doc.text(`Average per Day: ${report.summary?.averageWater || `${formatNumber(report.summary?.averageWaterMl)} ml`}`, rightColX + 4, y + 32);

  y += boxHeight + 5;
  checkPageBreak(45);

  // Box 3: Exercise Activity
  doc.setFillColor(...cardBg);
  doc.setDrawColor(...lightDivider);
  doc.roundedRect(leftColX, y, colWidth, boxHeight, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...darkBrown);
  doc.text('Exercise & Energy Output', leftColX + 4, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...mutedBrown);
  doc.text(`Total Energy Burned: ${formatNumber(report.exercise?.totalCaloriesBurned)} kcal`, leftColX + 4, y + 12);
  doc.text(`Total Active Duration: ${formatNumber(report.exercise?.totalDuration)} minutes`, leftColX + 4, y + 17);
  doc.text(`Total Workout Sessions: ${formatNumber(report.exercise?.totalSessions)} completed`, leftColX + 4, y + 22);
  doc.text(`Daily Avg Duration: ${formatNumber(report.exercise?.averageDailyDuration)} mins / day`, leftColX + 4, y + 27);
  doc.text(`Daily Avg Burn: ${formatNumber(report.exercise?.averageDailyBurn)} kcal / day`, leftColX + 4, y + 32);

  // Box 4: Weight Progress
  doc.setFillColor(...cardBg);
  doc.setDrawColor(...lightDivider);
  doc.roundedRect(rightColX, y, colWidth, boxHeight, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...darkBrown);
  doc.text('Weight Trend & Goal Progress', rightColX + 4, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...mutedBrown);

  const startWt = report.weight?.startingWeight !== null && report.weight?.startingWeight !== undefined
    ? `${report.weight.startingWeight} kg`
    : 'No data recorded';
  const currWt = report.weight?.latestWeight !== null && report.weight?.latestWeight !== undefined
    ? `${report.weight.latestWeight} kg`
    : 'No data recorded';
  const targetWt = report.weight?.targetWeight !== null && report.weight?.targetWeight !== undefined
    ? `${report.weight.targetWeight} kg`
    : 'No target set';

  const wtChange = report.weight?.change !== null && report.weight?.change !== undefined
    ? `${report.weight.change > 0 ? '+' : ''}${report.weight.change} kg`
    : '0 kg';

  doc.text(`Starting Weight: ${startWt}`, rightColX + 4, y + 12);
  doc.text(`Latest Weight: ${currWt}`, rightColX + 4, y + 17);
  doc.text(`Goal Target Weight: ${targetWt}`, rightColX + 4, y + 22);
  doc.text(`Net Weight Change: ${wtChange}`, rightColX + 4, y + 27);
  doc.text(`Goal Archetype: ${report.weight?.goalType || 'Maintain Weight'}`, rightColX + 4, y + 32);

  y += boxHeight + 6;

  // Weight history entries if included
  const weightLogs = report.weight?.history || [];
  if (weightLogs.length > 0) {
    checkPageBreak(25);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...darkBrown);
    doc.text('Weight History Logged in Period:', margin, y);
    y += 4;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...mutedBrown);

    const logSummary = weightLogs
      .slice(0, 7)
      .map((w) => `${w.date}: ${w.weightKg} kg${w.notes ? ` (${w.notes})` : ''}`)
      .join('  •  ');
    const splitLog = doc.splitTextToSize(logSummary, contentWidth);
    doc.text(splitLog, margin, y);
    y += splitLog.length * 3.5 + 4;
  }

  // Consistency explanation note
  if (report.consistency?.explanation) {
    checkPageBreak(18);
    doc.setFillColor(...cardBg);
    doc.setDrawColor(...lightDivider);
    doc.roundedRect(margin, y, contentWidth, 12, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...darkBrown);
    doc.text('Consistency Rating & Audit:', margin + 3, y + 4.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...mutedBrown);
    doc.text(report.consistency.explanation, margin + 3, y + 8.5);
    y += 16;
  }

  // 5. DOCUMENT FOOTER (On all pages)
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...lightDivider);
    doc.setLineWidth(0.2);
    doc.line(margin, pageHeight - 11, pageWidth - margin, pageHeight - 11);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...mutedBrown);
    doc.text(
      'Diet Manager • Confidential Personal Health Summary • Generated automatically from authenticated user logs',
      margin,
      pageHeight - 7
    );
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - 7, { align: 'right' });
  }

  // Download PDF
  const fileName = 'Diet_Manager_Weekly_Health_Summary.pdf';
  try {
    doc.save(fileName);
  } catch (saveErr) {
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      const blob = doc.output('blob');
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } else {
      throw saveErr;
    }
  }
}
