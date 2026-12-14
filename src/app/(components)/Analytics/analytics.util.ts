import toast from "react-hot-toast";
import ExcelJS from "exceljs";
import type {
  AnalyticsData,
  MonthlyAnalytics,
  PieChartDataPoint,
  YearlyAnalytics,
} from "../../../types/DTO/Account.Analytics.DTO";
import { formatDateTime } from "../../../utils/main.util";

type AnalyticsSnapshot = Pick<
  AnalyticsData,
  "monthly_analytics" | "yearly_analytics" | "summary"
>;

export function getSelectedMonthData(
  analytics: AnalyticsSnapshot | null,
  selectedMonth: string | null,
): MonthlyAnalytics | null {
  if (!analytics || !selectedMonth) return null;
  return (
    analytics.monthly_analytics.find((m) => m.month_code === selectedMonth) ||
    null
  );
}

export function getSelectedYearData(
  analytics: AnalyticsSnapshot | null,
  selectedYear: string | null,
): YearlyAnalytics | null {
  if (!analytics || !selectedYear) return null;
  return (
    analytics.yearly_analytics.find((y) => y.year_code === selectedYear) || null
  );
}

export function formatAnalyticsCurrency(
  amount: number,
  currency: "USD" | "INR" = "INR",
): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currency === "USD" ? "USD" : "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatCompactCurrency(
  amount: number,
  currency: "USD" | "INR" = "INR",
): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currency === "USD" ? "USD" : "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
    notation: "compact",
    compactDisplay: "short",
  }).format(amount);
}

export function formatAnalyticsNumber(num: number): string {
  return new Intl.NumberFormat("en-IN").format(num);
}

/** Builds a detailed CA-style audit log workbook and downloads it as xlsx. */
export async function exportAnalyticsExcel(
  analytics: AnalyticsSnapshot | null,
  email?: string | null,
): Promise<void> {
  if (!analytics) return;
  const allTrades = analytics.monthly_analytics.flatMap(
    (month) => month.trades,
  );
  const safeEmail = (email || (analytics as AnalyticsData).meta?.username || "User")
    .toString()
    .trim();
  const filename = `Crosstrade Report - ${safeEmail}.xlsx`;

  const headers = [
    "Trade ID",
    "Date & Time",
    "Currency",
    "Payment Method",
    "Amount Received",
    "Net Amount",
    "Conversion Rate",
    "USD Converted to INR",
    "Combined INR Value",
    "Rate",
    "Traded With (Discord ID)",
    "Trade With Name",
    "Transaction ID",
    "Sold Currencies",
    "Bot Name",
    "Bot Account",
    "Traded",
    "Paid",
    "Trade Link",
    "Note",
  ];

  const widths = [
    10, 20, 10, 14, 16, 14, 16, 20, 20, 12, 24, 20, 24, 16, 18, 20, 8, 8,
    32, 44,
  ];

  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("Crosstrade Audit Log");

  // Title row
  const lastCol = headers.length;
  worksheet.mergeCells(1, 1, 1, lastCol);
  const titleCell = worksheet.getCell(1, 1);
  titleCell.value = `Crosstrade Report - ${safeEmail}`;
  titleCell.font = { size: 16, bold: true, color: { argb: "FFFFFFFF" } };
  titleCell.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF1F2937" },
  };
  titleCell.alignment = { horizontal: "center", vertical: "middle" };
  worksheet.getRow(1).height = 30;

  // Header row
  const headerRow = worksheet.addRow(headers);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF374151" },
  };
  headerRow.alignment = {
    horizontal: "center",
    vertical: "middle",
    wrapText: true,
    indent: 1,
  };
  headerRow.height = 26;
  headerRow.eachCell((cell) => {
    cell.border = {
      top: { style: "thin", color: { argb: "FF4B5563" } },
      left: { style: "thin", color: { argb: "FF4B5563" } },
      bottom: { style: "thin", color: { argb: "FF4B5563" } },
      right: { style: "thin", color: { argb: "FF4B5563" } },
    };
  });

  // Data rows
  allTrades.forEach((trade) => {
    const row = worksheet.addRow([
      trade.id,
      formatDateTime(trade.date),
      trade.currency.toUpperCase(),
      trade.crosstrade_via ? trade.crosstrade_via.toUpperCase() : "N/A",
      trade.amount_received,
      trade.net_amount,
      trade.conversion_rate ?? "N/A",
      trade.usd_converted_to_inr ?? "N/A",
      trade.combined_inr_value ?? "N/A",
      trade.rate || "N/A",
      trade.traded_with || "N/A",
      trade.trade_with_name || "N/A",
      trade.transaction_id || "N/A",
      trade.sold_currencies ?? "N/A",
      trade.bot_name || "N/A",
      trade.bot_account_name || "N/A",
      trade.traded ? "Yes" : "No",
      trade.paid ? "Yes" : "No",
      trade.trade_link || "N/A",
      trade.note || "N/A",
    ]);
    row.alignment = { vertical: "top", wrapText: true, indent: 1 };
    row.height = 18;
    row.eachCell((cell) => {
      cell.border = {
        top: { style: "thin", color: { argb: "FF374151" } },
        left: { style: "thin", color: { argb: "FF374151" } },
        bottom: { style: "thin", color: { argb: "FF374151" } },
        right: { style: "thin", color: { argb: "FF374151" } },
      };
    });
  });

  // Column widths
  worksheet.columns = headers.map((_, index) => ({
    width: widths[index] ?? 14,
  }));

  // Freeze title + header
  worksheet.views = [{ state: "frozen", xSplit: 0, ySplit: 2 }];

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  window.URL.revokeObjectURL(url);
  toast.success("Analytics exported successfully!");
}

export function getPieChartData(
  analytics: AnalyticsSnapshot | null,
): PieChartDataPoint[] {
  if (!analytics) return [];
  const totalUSD = analytics.summary.total_usd_converted_to_inr;
  const totalINR = analytics.summary.total_inr_amount;
  const total = analytics.summary.total_combined_inr;
  return [
    {
      name: "USD Trades (Converted to INR)",
      label: "USD Converted",
      value: totalUSD,
      percentage: total > 0 ? (totalUSD / total) * 100 : 0,
      currency: "INR",
      color: "#4ade80",
    },
    {
      name: "INR Trades",
      label: "Direct INR",
      value: totalINR,
      percentage: total > 0 ? (totalINR / total) * 100 : 0,
      currency: "INR",
      color: "#fbbf24",
    },
  ];
}

export function getAdditionalStats(analytics: AnalyticsSnapshot | null) {
  if (!analytics) return null;
  const { summary } = analytics;
  const totalValue = summary.total_combined_inr;
  const totalTrades = summary.total_trades;
  const usdCount = summary.currency_breakdown.usd.count;
  const inrCount = summary.currency_breakdown.inr.count;
  const largestTrade = analytics.monthly_analytics
    .flatMap((m) => m.trades)
    .reduce(
      (max, trade) => {
        const value = trade.combined_inr_value || 0;
        return value > (max?.value || 0) ? { value, date: trade.date } : max;
      },
      {} as { value: number; date: string } | null,
    );
  const monthlyAverage =
    analytics.monthly_analytics.length > 0
      ? totalValue / analytics.monthly_analytics.length
      : 0;
  return {
    largestTrade,
    monthlyAverage,
    usdToInrRatio: usdCount > 0 ? (usdCount / totalTrades) * 100 : 0,
    inrRatio: inrCount > 0 ? (inrCount / totalTrades) * 100 : 0,
    avgTradesPerMonth:
      analytics.monthly_analytics.length > 0
        ? totalTrades / analytics.monthly_analytics.length
        : 0,
  };
}
