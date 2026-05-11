import {
  PrismaClient,
  type CompanyStatus,
  type DecisionRole,
  type InteractionType,
} from "@prisma/client";

const prisma = new PrismaClient();

const RESET =
  process.env.SEED_RESET === "true" || process.argv.includes("--reset");

// ============================================================
// Templates
// ============================================================

const TAGS = [
  { name: "Strategic", color: "#3b82f6" },
  { name: "VIP", color: "#eab308" },
  { name: "Hot Lead", color: "#ef4444" },
  { name: "Long-term", color: "#22c55e" },
  { name: "Enterprise", color: "#8b5cf6" },
  { name: "SMB", color: "#06b6d4" },
  { name: "Renewal", color: "#f97316" },
  { name: "Investor", color: "#ec4899" },
];

interface CompanyData {
  name: string;
  industry: string;
  status: CompanyStatus;
  website?: string;
  phone?: string;
  address?: string;
  notes?: string;
  tags: string[];
}

const COMPANIES: CompanyData[] = [
  {
    name: "Acme Logistics",
    industry: "Logistics",
    status: "ACTIVE",
    website: "https://acme-logistics.example",
    phone: "+84 28 1234 5678",
    address: "123 Pasteur, Q.1, TP.HCM",
    notes: "Khách hàng top 3 doanh thu 2026. Quan hệ chiến lược.",
    tags: ["Strategic", "VIP"],
  },
  {
    name: "Brightway Tech",
    industry: "SaaS",
    status: "PROSPECT",
    website: "https://brightway.example",
    phone: "+84 24 9999 8888",
    address: "Keangnam Tower, Hà Nội",
    notes: "Đang chạy POC tới hết tháng 6. Khả năng chốt cao.",
    tags: ["Hot Lead", "Enterprise"],
  },
  {
    name: "Coastal Foods",
    industry: "F&B",
    status: "ACTIVE",
    website: "https://coastalfoods.example",
    phone: "+84 28 5555 1212",
    address: "Đà Nẵng",
    tags: ["Long-term"],
  },
  {
    name: "Delta Manufacturing",
    industry: "Manufacturing",
    status: "DORMANT",
    phone: "+84 251 333 4444",
    address: "KCN Biên Hoà 2, Đồng Nai",
    notes: "Không phản hồi từ tháng 11/2025. Cần break-the-ice.",
    tags: [],
  },
  {
    name: "Echo Retail Group",
    industry: "Retail",
    status: "ACTIVE",
    website: "https://echo-retail.example",
    address: "Q.7, TP.HCM",
    notes: "Hợp đồng renewal Q3 2026. 4 chuỗi cửa hàng.",
    tags: ["Renewal", "VIP"],
  },
  {
    name: "FinPay Vietnam",
    industry: "Fintech",
    status: "PROSPECT",
    website: "https://finpay.example",
    address: "Saigon Centre, Q.1, TP.HCM",
    notes: "Series B vừa raise, có ngân sách lớn.",
    tags: ["Hot Lead", "Investor"],
  },
  {
    name: "Greenfield Agriculture",
    industry: "Agriculture",
    status: "ACTIVE",
    phone: "+84 274 666 7777",
    address: "Bình Dương",
    tags: ["Long-term", "SMB"],
  },
  {
    name: "Horizon Media",
    industry: "Media & Entertainment",
    status: "LOST",
    website: "https://horizon-media.example",
    notes: "Đã chọn đối thủ Y vào tháng 02/2026. Re-engage sau 12 tháng.",
    tags: [],
  },
  {
    name: "InnovateMD Health",
    industry: "Healthcare",
    status: "ACTIVE",
    website: "https://innovatemd.example",
    address: "Q.3, TP.HCM",
    notes: "Bệnh viện tư & phòng khám chuỗi. Compliance quan trọng.",
    tags: ["Enterprise", "Strategic"],
  },
  {
    name: "JadeStone Hotels",
    industry: "Hospitality",
    status: "ACTIVE",
    phone: "+84 234 888 9999",
    address: "Huế",
    notes: "Chuỗi 4 khách sạn 5 sao miền Trung.",
    tags: ["VIP"],
  },
  {
    name: "Kontum Coffee Co",
    industry: "F&B",
    status: "PROSPECT",
    address: "Kontum",
    tags: ["SMB"],
  },
  {
    name: "LotusBank",
    industry: "Banking",
    status: "DORMANT",
    website: "https://lotusbank.example",
    notes: "Project bị hoãn vô thời hạn vì re-org.",
    tags: ["Enterprise"],
  },
];

interface ContactData {
  firstName: string;
  lastName: string;
  title: string;
  decisionRole: DecisionRole;
  email?: string;
  phone?: string;
  linkedinUrl?: string;
  birthday?: string;
  notes?: string;
  primaryCompany: string;
  roleAtCo: string;
}

const CONTACTS: ContactData[] = [
  // Acme Logistics
  { firstName: "An", lastName: "Nguyễn", title: "CEO", decisionRole: "DECISION_MAKER", email: "an.nguyen@acme-logistics.example", phone: "+84 90 111 2222", birthday: "1980-05-15", primaryCompany: "Acme Logistics", roleAtCo: "CEO" },
  { firstName: "Bình", lastName: "Trần", title: "Operations Director", decisionRole: "INFLUENCER", email: "binh.tran@acme-logistics.example", phone: "+84 90 333 4444", birthday: "1985-07-22", primaryCompany: "Acme Logistics", roleAtCo: "Operations Director" },
  { firstName: "Chi", lastName: "Lê", title: "CFO", decisionRole: "DECISION_MAKER", email: "chi.le@acme-logistics.example", birthday: "1982-11-03", primaryCompany: "Acme Logistics", roleAtCo: "CFO" },
  { firstName: "Dũng", lastName: "Phạm", title: "Head of IT", decisionRole: "CHAMPION", email: "dung.pham@acme-logistics.example", birthday: "1990-03-18", primaryCompany: "Acme Logistics", roleAtCo: "Head of IT" },

  // Brightway Tech
  { firstName: "Eva", lastName: "Hoàng", title: "CTO", decisionRole: "DECISION_MAKER", email: "eva.hoang@brightway.example", phone: "+84 91 555 6666", birthday: "1988-05-25", primaryCompany: "Brightway Tech", roleAtCo: "CTO" },
  { firstName: "Phong", lastName: "Vũ", title: "Engineering Lead", decisionRole: "CHAMPION", email: "phong.vu@brightway.example", birthday: "1992-09-10", primaryCompany: "Brightway Tech", roleAtCo: "Engineering Lead" },
  { firstName: "Giang", lastName: "Đỗ", title: "Head of Procurement", decisionRole: "GATEKEEPER", email: "giang.do@brightway.example", primaryCompany: "Brightway Tech", roleAtCo: "Head of Procurement" },

  // Coastal Foods
  { firstName: "Hà", lastName: "Bùi", title: "COO", decisionRole: "DECISION_MAKER", email: "ha.bui@coastalfoods.example", phone: "+84 92 777 8888", birthday: "1975-12-01", primaryCompany: "Coastal Foods", roleAtCo: "COO" },
  { firstName: "Hải", lastName: "Ngô", title: "Logistics Manager", decisionRole: "USER", email: "hai.ngo@coastalfoods.example", primaryCompany: "Coastal Foods", roleAtCo: "Logistics Manager" },

  // Delta Manufacturing
  { firstName: "Khanh", lastName: "Đặng", title: "Plant Manager", decisionRole: "INFLUENCER", email: "khanh.dang@delta-mfg.example", primaryCompany: "Delta Manufacturing", roleAtCo: "Plant Manager" },

  // Echo Retail Group
  { firstName: "Linh", lastName: "Trần", title: "Chairwoman", decisionRole: "DECISION_MAKER", email: "linh.tran@echo-retail.example", phone: "+84 93 222 3333", birthday: "1970-05-20", primaryCompany: "Echo Retail Group", roleAtCo: "Chairwoman" },
  { firstName: "Minh", lastName: "Hoàng", title: "Head of Digital", decisionRole: "CHAMPION", email: "minh.hoang@echo-retail.example", birthday: "1991-06-30", primaryCompany: "Echo Retail Group", roleAtCo: "Head of Digital" },
  { firstName: "Nam", lastName: "Lê", title: "Procurement Lead", decisionRole: "GATEKEEPER", email: "nam.le@echo-retail.example", primaryCompany: "Echo Retail Group", roleAtCo: "Procurement Lead" },

  // FinPay Vietnam
  { firstName: "Oanh", lastName: "Phạm", title: "VP Engineering", decisionRole: "CHAMPION", email: "oanh.pham@finpay.example", phone: "+84 94 444 5555", birthday: "1986-08-15", primaryCompany: "FinPay Vietnam", roleAtCo: "VP Engineering" },
  { firstName: "Phương", lastName: "Nguyễn", title: "Founder & CEO", decisionRole: "DECISION_MAKER", email: "phuong.nguyen@finpay.example", birthday: "1983-04-11", primaryCompany: "FinPay Vietnam", roleAtCo: "Founder & CEO" },

  // Greenfield Agriculture
  { firstName: "Quân", lastName: "Vũ", title: "Owner", decisionRole: "DECISION_MAKER", email: "quan.vu@greenfield-ag.example", phone: "+84 95 999 0000", birthday: "1965-10-05", primaryCompany: "Greenfield Agriculture", roleAtCo: "Owner" },
  { firstName: "Rosa", lastName: "Lê", title: "Operations Lead", decisionRole: "USER", email: "rosa.le@greenfield-ag.example", primaryCompany: "Greenfield Agriculture", roleAtCo: "Operations Lead" },

  // Horizon Media
  { firstName: "Sơn", lastName: "Đỗ", title: "Director", decisionRole: "DECISION_MAKER", email: "son.do@horizon-media.example", primaryCompany: "Horizon Media", roleAtCo: "Director" },

  // InnovateMD Health
  { firstName: "Tâm", lastName: "Bùi", title: "CEO", decisionRole: "DECISION_MAKER", email: "tam.bui@innovatemd.example", phone: "+84 96 111 2222", birthday: "1978-05-12", primaryCompany: "InnovateMD Health", roleAtCo: "CEO" },
  { firstName: "Uyên", lastName: "Trần", title: "CIO", decisionRole: "CHAMPION", email: "uyen.tran@innovatemd.example", birthday: "1989-02-28", primaryCompany: "InnovateMD Health", roleAtCo: "CIO" },
  { firstName: "Vy", lastName: "Hoàng", title: "Compliance Officer", decisionRole: "INFLUENCER", email: "vy.hoang@innovatemd.example", primaryCompany: "InnovateMD Health", roleAtCo: "Compliance Officer" },

  // JadeStone Hotels
  { firstName: "Xuân", lastName: "Phạm", title: "General Manager", decisionRole: "DECISION_MAKER", email: "xuan.pham@jadestone.example", phone: "+84 97 333 4444", birthday: "1972-05-30", primaryCompany: "JadeStone Hotels", roleAtCo: "General Manager" },
  { firstName: "Yến", lastName: "Ngô", title: "Head of Marketing", decisionRole: "INFLUENCER", email: "yen.ngo@jadestone.example", primaryCompany: "JadeStone Hotels", roleAtCo: "Head of Marketing" },

  // Kontum Coffee Co
  { firstName: "Trang", lastName: "Đỗ", title: "Founder", decisionRole: "DECISION_MAKER", email: "trang.do@kontum-coffee.example", phone: "+84 98 555 6666", birthday: "1987-05-28", primaryCompany: "Kontum Coffee Co", roleAtCo: "Founder" },

  // LotusBank
  { firstName: "Bảo", lastName: "Lê", title: "Head of Innovation", decisionRole: "INFLUENCER", email: "bao.le@lotusbank.example", primaryCompany: "LotusBank", roleAtCo: "Head of Innovation" },
];

// Multi-company contacts (board members, advisors)
const EXTRA_LINKS = [
  { contact: "Linh Trần", company: "InnovateMD Health", isPrimary: false, roleAtCo: "Board Advisor" },
  { contact: "Phương Nguyễn", company: "Brightway Tech", isPrimary: false, roleAtCo: "Investor / Advisor" },
  { contact: "An Nguyễn", company: "Coastal Foods", isPrimary: false, roleAtCo: "Strategic Partner" },
];

// ============================================================
// Interaction templates
// ============================================================

const SUBJECT_TEMPLATES: Record<InteractionType, string[]> = {
  CALL: [
    "Gọi follow-up tiến độ tuần",
    "Gọi confirm timeline triển khai",
    "Gọi cập nhật ngân sách Q2",
    "Gọi xin feedback sau demo",
    "Gọi chào hỏi đầu tuần",
    "Gọi xác nhận deliverable",
    "Gọi review SLA",
    "Gọi thông báo thay đổi scope",
  ],
  EMAIL: [
    "Gửi proposal phiên bản mới",
    "Báo giá chi tiết kèm SLA",
    "Tổng hợp action items sau họp",
    "Gửi case study tham khảo",
    "Reply về điều khoản hợp đồng",
    "Forward report Q1",
    "Gửi tài liệu onboarding",
    "Chia sẻ roadmap 6 tháng",
  ],
  MEETING: [
    "Họp review tiến độ tuần",
    "Kickoff workshop triển khai",
    "Demo sản phẩm cho team kỹ thuật",
    "QBR — Quarterly Business Review",
    "Họp align roadmap 2026",
    "Họp resolve blocker",
  ],
  NOTE: [
    "Ghi nhanh: cần check thêm",
    "Note nội bộ về requirement",
    "Insight từ research thị trường",
    "Lưu ý ngân sách khách",
    "Cảnh báo: đối thủ đang pitch",
  ],
  MESSAGE: [
    "Zalo trao đổi nhanh",
    "Slack ping về deadline",
    "Tin nhắn chúc mừng cá nhân",
    "Telegram update tiến độ",
  ],
  EVENT: [
    "Tham dự sự kiện ngành",
    "Networking dinner",
    "Coffee chat ngắn",
  ],
};

const SUMMARY_TEMPLATES: Record<InteractionType, string[]> = {
  CALL: [
    "Trao đổi 15 phút về tiến độ. Khách yêu cầu thêm tài liệu kỹ thuật.",
    "Khách báo bận cuối tuần này, dời lịch sang đầu tuần sau.",
    "Đồng ý mở rộng scope thêm module reporting.",
    "Bàn về mức giảm giá cho gói 3 năm — khách quan tâm.",
    "Chia sẻ feedback positive sau buổi demo lần 2.",
  ],
  EMAIL: [
    "Đã gửi proposal v2 với điều khoản SLA mới.",
    "Khách phản hồi tích cực, sẽ trình ban điều hành.",
    "Trao đổi qua email về timeline triển khai chi tiết.",
    "Gửi link tài liệu onboarding cho team mới.",
    "Forward báo cáo + giải trình variance Q1.",
  ],
  MEETING: [
    "Họp 1 tiếng, xác định 3 ưu tiên: data sync, dashboard, mobile.",
    "Demo thành công — team kỹ thuật khách đánh giá cao.",
    "Workshop kickoff với 8 người. Tinh thần tốt.",
    "QBR — đạt 110% target. Cam kết tăng volume Q3.",
    "Resolve blocker tích hợp SSO. Action item rõ ràng.",
  ],
  NOTE: [
    "Cần follow up về budget mid-month.",
    "Khách đã chuyển CFO mới — cẩn trọng cách tiếp cận.",
    "Phát hiện đối thủ Y đang pitch song song.",
  ],
  MESSAGE: [
    "Trao đổi nhanh: confirm sẽ join workshop thứ 5.",
    "Chúc mừng khách vừa nhận giải thưởng ngành.",
    "Hỏi thăm gia đình + cập nhật tiến độ ngắn.",
  ],
  EVENT: [
    "Gặp tại Vietnam Web Summit. Trao đổi 20 phút.",
    "Networking dinner — ngồi cùng bàn với CEO.",
  ],
};

// ============================================================
// Hand-crafted highlights (last 7 days) — show on dashboard
// ============================================================

interface HighlightInteraction {
  companyName: string;
  contactName: string | null;
  daysAgo: number;
  type: InteractionType;
  subject: string;
  summary: string;
  nextSteps?: string;
}

const HIGHLIGHT_INTERACTIONS: HighlightInteraction[] = [
  { companyName: "Acme Logistics", contactName: "An Nguyễn", daysAgo: 1, type: "MEETING", subject: "Họp review Q2 mở rộng vận hành miền Bắc", summary: "Acme cam kết tăng volume 30% nếu Q2 đạt SLA. Đã align 3 milestone chính: kho HP, fleet routing, dashboard.", nextSteps: "Gửi proposal mở rộng kho Hải Phòng trước 15/05." },
  { companyName: "Brightway Tech", contactName: "Eva Hoàng", daysAgo: 1, type: "CALL", subject: "POC tuần 4 — review kết quả", summary: "POC chạy ổn định, throughput đạt 1.2x baseline. Eva muốn thêm module audit log trước khi UAT.", nextSteps: "Push hotfix audit log + lên kế hoạch UAT tuần này." },
  { companyName: "Echo Retail Group", contactName: "Linh Trần", daysAgo: 2, type: "EMAIL", subject: "Renewal hợp đồng 2026-2027", summary: "Đã gửi đề xuất gia hạn 18 tháng kèm 5% giảm giá theo loyalty tier.", nextSteps: "Theo dõi reply từ Linh trước thứ Sáu." },
  { companyName: "InnovateMD Health", contactName: "Tâm Bùi", daysAgo: 2, type: "MEETING", subject: "Workshop compliance HIPAA", summary: "Họp 2 tiếng cùng team Compliance. Identify 4 gap cần đóng trước Q3 audit.", nextSteps: "Vy Hoàng (Compliance Officer) gửi gap list chính thức trong tuần." },
  { companyName: "FinPay Vietnam", contactName: "Oanh Phạm", daysAgo: 3, type: "CALL", subject: "Đánh giá kết quả pilot tháng 4", summary: "Pilot vượt KPI conversion 18%. Founder Phương muốn scale toàn thị trường VN.", nextSteps: "Đề xuất plan rollout 5 thành phố trước 20/05." },
  { companyName: "Coastal Foods", contactName: "Hà Bùi", daysAgo: 3, type: "MESSAGE", subject: "Zalo: confirm khảo sát kho lạnh", summary: "Hà confirm khảo sát thứ Tư tuần sau, có Hải Ngô đi cùng." },
  { companyName: "JadeStone Hotels", contactName: "Xuân Phạm", daysAgo: 4, type: "EMAIL", subject: "Báo giá hệ thống PMS mới", summary: "Đã gửi báo giá 3 tier (Standard/Pro/Enterprise) cho 4 chi nhánh. Tổng giá trị ~3.2 tỷ." },
  { companyName: "Greenfield Agriculture", contactName: "Quân Vũ", daysAgo: 4, type: "MEETING", subject: "Site visit nông trại Bình Dương", summary: "Đi thực địa cùng Quân, xem 2 nông trại 50ha. Có tiềm năng triển khai IoT sensor." },
  { companyName: "Acme Logistics", contactName: "Bình Trần", daysAgo: 5, type: "CALL", subject: "Theo dõi onboarding warehouse staff", summary: "Đã train 12/15 nhân viên. Cần thêm 1 buổi cho ca tối." },
  { companyName: "Brightway Tech", contactName: "Phong Vũ", daysAgo: 5, type: "EMAIL", subject: "Tài liệu API integration v2.3", summary: "Gửi spec mới + Postman collection cho team Phong." },
  { companyName: "Acme Logistics", contactName: "Chi Lê", daysAgo: 6, type: "EMAIL", subject: "Báo cáo P&L Q1 cho audit", summary: "Forward báo cáo audit Q1 + giải trình variance vận hành." },
  { companyName: "InnovateMD Health", contactName: "Uyên Trần", daysAgo: 6, type: "NOTE", subject: "Insight: bệnh viện công đang số hoá nhanh", summary: "Uyên chia sẻ định hướng MoH 2026-2030. Nhiều cơ hội mở rộng sang khu vực công." },
  { companyName: "Kontum Coffee Co", contactName: "Trang Đỗ", daysAgo: 7, type: "EVENT", subject: "Gặp tại Specialty Coffee Expo 2026", summary: "Networking 30 phút tại booth. Trang quan tâm POS + inventory." },
];

// ============================================================
// Filler interaction plan — for heatmap density
// ============================================================

interface FillerPlan {
  company: string;
  contact: string;
  count: number;
  daysSpread: number;
  startDaysAgo?: number;
}

const FILLER_PLAN: FillerPlan[] = [
  // Active relationships
  { company: "Acme Logistics", contact: "An Nguyễn", count: 18, daysSpread: 75, startDaysAgo: 8 },
  { company: "Acme Logistics", contact: "Bình Trần", count: 6, daysSpread: 60, startDaysAgo: 8 },
  { company: "Brightway Tech", contact: "Eva Hoàng", count: 12, daysSpread: 70, startDaysAgo: 8 },
  { company: "Brightway Tech", contact: "Phong Vũ", count: 8, daysSpread: 60, startDaysAgo: 8 },
  { company: "Coastal Foods", contact: "Hà Bùi", count: 8, daysSpread: 75, startDaysAgo: 8 },
  { company: "Echo Retail Group", contact: "Linh Trần", count: 10, daysSpread: 80, startDaysAgo: 8 },
  { company: "Echo Retail Group", contact: "Minh Hoàng", count: 5, daysSpread: 60, startDaysAgo: 8 },
  { company: "FinPay Vietnam", contact: "Oanh Phạm", count: 7, daysSpread: 50, startDaysAgo: 8 },
  { company: "Greenfield Agriculture", contact: "Quân Vũ", count: 5, daysSpread: 75, startDaysAgo: 8 },
  { company: "InnovateMD Health", contact: "Tâm Bùi", count: 9, daysSpread: 70, startDaysAgo: 8 },
  { company: "InnovateMD Health", contact: "Uyên Trần", count: 4, daysSpread: 60, startDaysAgo: 8 },
  { company: "JadeStone Hotels", contact: "Xuân Phạm", count: 6, daysSpread: 70, startDaysAgo: 8 },
  { company: "Kontum Coffee Co", contact: "Trang Đỗ", count: 3, daysSpread: 60, startDaysAgo: 8 },
  // Dormant — old interactions only
  { company: "Delta Manufacturing", contact: "Khanh Đặng", count: 3, daysSpread: 30, startDaysAgo: 75 },
  { company: "LotusBank", contact: "Bảo Lê", count: 2, daysSpread: 30, startDaysAgo: 80 },
  // Lost — old interactions
  { company: "Horizon Media", contact: "Sơn Đỗ", count: 4, daysSpread: 45, startDaysAgo: 60 },
];

// ============================================================
// Reminders
// ============================================================

interface ReminderData {
  title: string;
  notes?: string;
  daysOffset: number; // negative = overdue, 0 = today, positive = upcoming
  contact?: string;
  company?: string;
  completed?: boolean;
}

const REMINDER_DATA: ReminderData[] = [
  // Overdue
  { title: "Theo dõi gia hạn hợp đồng Acme Q2", notes: "Hết hạn 30/06 — cần chốt gia hạn trước cuối tháng.", daysOffset: -7, contact: "An Nguyễn", company: "Acme Logistics" },
  { title: "Reply email báo giá Echo Retail", notes: "Đã quá 3 ngày chưa phản hồi.", daysOffset: -3, contact: "Linh Trần", company: "Echo Retail Group" },
  { title: "Gọi lại Khanh Đặng (Delta Manufacturing)", notes: "Đã 5 tháng không liên lạc. Cần break-the-ice.", daysOffset: -1, contact: "Khanh Đặng", company: "Delta Manufacturing" },

  // Today
  { title: "Gọi An review proposal mở rộng kho HP", daysOffset: 0, contact: "An Nguyễn", company: "Acme Logistics" },
  { title: "Confirm lịch UAT cho Eva Hoàng", daysOffset: 0, contact: "Eva Hoàng", company: "Brightway Tech" },
  { title: "Chuẩn bị slide QBR InnovateMD", daysOffset: 0, contact: "Tâm Bùi", company: "InnovateMD Health" },
  { title: "Wish happy birthday Tâm Bùi 🎂", notes: "CEO InnovateMD — sinh nhật 12/05.", daysOffset: 0, contact: "Tâm Bùi", company: "InnovateMD Health" },

  // Upcoming
  { title: "Gửi dataset POC bổ sung cho Phong Vũ", daysOffset: 1, contact: "Phong Vũ", company: "Brightway Tech" },
  { title: "Site visit kho lạnh Coastal Foods", daysOffset: 2, contact: "Hà Bùi", company: "Coastal Foods" },
  { title: "Pitch deck cho FinPay rollout 5 TP", daysOffset: 4, contact: "Phương Nguyễn", company: "FinPay Vietnam" },
  { title: "Họp QBR JadeStone Hotels", daysOffset: 7, contact: "Xuân Phạm", company: "JadeStone Hotels" },
  { title: "Theo dõi POC Brightway tuần 6", daysOffset: 14, contact: "Eva Hoàng", company: "Brightway Tech" },
  { title: "Chuẩn bị thiệp chúc mừng An Nguyễn", notes: "Sinh nhật 15/05.", daysOffset: 6, contact: "An Nguyễn", company: "Acme Logistics" },

  // Completed (recent)
  { title: "Gọi Linh chúc mừng giải thưởng", daysOffset: -5, completed: true, contact: "Linh Trần", company: "Echo Retail Group" },
  { title: "Gửi case study cho Oanh", daysOffset: -2, completed: true, contact: "Oanh Phạm", company: "FinPay Vietnam" },
];

// ============================================================
// Helpers
// ============================================================

function daysAgoDate(n: number): Date {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  d.setUTCHours(
    1 + Math.floor(Math.random() * 9),
    Math.floor(Math.random() * 60),
    0,
    0
  );
  return d;
}

function daysFromNowDate(n: number, hour = 9): Date {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + n);
  d.setUTCHours(hour, 0, 0, 0);
  return d;
}

function pickWeighted<T>(items: Array<{ value: T; weight: number }>): T {
  const total = items.reduce((s, it) => s + it.weight, 0);
  let r = Math.random() * total;
  for (const it of items) {
    r -= it.weight;
    if (r <= 0) return it.value;
  }
  return items[items.length - 1].value;
}

function pickFrom<T>(arr: T[], i: number): T {
  return arr[i % arr.length];
}

interface GeneratedInteraction {
  companyName: string;
  contactName: string | null;
  daysAgo: number;
  type: InteractionType;
  subject: string;
  summary: string;
}

function generateFiller(plan: FillerPlan): GeneratedInteraction[] {
  const out: GeneratedInteraction[] = [];
  const typeWeights = [
    { value: "CALL" as InteractionType, weight: 30 },
    { value: "EMAIL" as InteractionType, weight: 35 },
    { value: "MEETING" as InteractionType, weight: 15 },
    { value: "NOTE" as InteractionType, weight: 10 },
    { value: "MESSAGE" as InteractionType, weight: 8 },
    { value: "EVENT" as InteractionType, weight: 2 },
  ];
  const start = plan.startDaysAgo ?? 1;
  for (let i = 0; i < plan.count; i++) {
    const daysAgo = start + Math.floor(Math.random() * plan.daysSpread);
    const type = pickWeighted(typeWeights);
    out.push({
      companyName: plan.company,
      contactName: Math.random() < 0.85 ? plan.contact : null,
      daysAgo,
      type,
      subject: pickFrom(SUBJECT_TEMPLATES[type], i + Math.floor(Math.random() * 3)),
      summary: pickFrom(SUMMARY_TEMPLATES[type], i + Math.floor(Math.random() * 3)),
    });
  }
  return out;
}

// ============================================================
// Main
// ============================================================

async function main() {
  const email = process.env.ADMIN_EMAIL ?? "xnohat@gmail.com";
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    console.log(
      `[seed] No user with email ${email}. Run 'npm run db:seed:admin' first.`
    );
    return;
  }
  const userId = user.id;

  if (RESET) {
    console.log(`[seed] SEED_RESET — wiping demo data for ${email}...`);
    await prisma.reminder.deleteMany({ where: { userId } });
    await prisma.interaction.deleteMany({ where: { userId } });
    await prisma.contact.deleteMany({ where: { userId } });
    await prisma.company.deleteMany({ where: { userId } });
    await prisma.tag.deleteMany({ where: { userId } });
    console.log(`[seed] Wiped.`);
  } else {
    const existing = await prisma.company.count({ where: { userId } });
    if (existing > 0) {
      console.log(
        `[seed] User ${email} already has ${existing} companies — skipping.`
      );
      console.log(
        `[seed] To wipe and reseed, run: npm run db:seed -- --reset`
      );
      return;
    }
  }

  // Tags
  const tagMap = new Map<string, string>();
  for (const t of TAGS) {
    const tag = await prisma.tag.upsert({
      where: { userId_name: { userId, name: t.name } },
      create: { userId, name: t.name, color: t.color },
      update: { color: t.color },
    });
    tagMap.set(t.name, tag.id);
  }
  console.log(`[seed] ${tagMap.size} tags`);

  // Companies
  const companyMap = new Map<string, string>();
  for (const c of COMPANIES) {
    const company = await prisma.company.create({
      data: {
        userId,
        name: c.name,
        industry: c.industry,
        website: c.website,
        phone: c.phone,
        address: c.address,
        status: c.status,
        notes: c.notes,
        tags: {
          connect: c.tags
            .map((n) => tagMap.get(n))
            .filter((id): id is string => Boolean(id))
            .map((id) => ({ id })),
        },
      },
    });
    companyMap.set(c.name, company.id);
  }
  console.log(`[seed] ${companyMap.size} companies`);

  // Contacts
  const contactMap = new Map<string, string>();
  for (const c of CONTACTS) {
    const companyId = companyMap.get(c.primaryCompany);
    if (!companyId) continue;
    const contact = await prisma.contact.create({
      data: {
        userId,
        firstName: c.firstName,
        lastName: c.lastName,
        title: c.title,
        decisionRole: c.decisionRole,
        email: c.email,
        phone: c.phone,
        linkedinUrl: c.linkedinUrl,
        birthday: c.birthday
          ? new Date(c.birthday + "T00:00:00.000Z")
          : undefined,
        notes: c.notes,
        companyLinks: {
          create: {
            companyId,
            isPrimary: true,
            roleAtCo: c.roleAtCo,
          },
        },
      },
    });
    contactMap.set(`${c.firstName} ${c.lastName}`, contact.id);
  }
  console.log(`[seed] ${contactMap.size} contacts`);

  // Extra company links
  let linkCount = 0;
  for (const link of EXTRA_LINKS) {
    const contactId = contactMap.get(link.contact);
    const companyId = companyMap.get(link.company);
    if (!contactId || !companyId) continue;
    await prisma.contactCompany.create({
      data: {
        contactId,
        companyId,
        isPrimary: link.isPrimary,
        roleAtCo: link.roleAtCo,
      },
    });
    linkCount++;
  }
  console.log(`[seed] ${linkCount} extra company links`);

  // Interactions: highlights + filler
  const allInteractions: GeneratedInteraction[] = [
    ...HIGHLIGHT_INTERACTIONS.map((h) => ({
      companyName: h.companyName,
      contactName: h.contactName,
      daysAgo: h.daysAgo,
      type: h.type,
      subject: h.subject,
      summary: h.summary,
    })),
    ...FILLER_PLAN.flatMap((p) => generateFiller(p)),
  ];

  // Build createMany payload + collect nextSteps separately
  const interactionRows = allInteractions.map((it, idx) => {
    const companyId = companyMap.get(it.companyName) ?? null;
    const contactId = it.contactName ? contactMap.get(it.contactName) ?? null : null;
    const highlight = idx < HIGHLIGHT_INTERACTIONS.length
      ? HIGHLIGHT_INTERACTIONS[idx]
      : null;
    return {
      userId,
      type: it.type,
      occurredAt: daysAgoDate(it.daysAgo),
      subject: it.subject,
      summary: it.summary,
      nextSteps: highlight?.nextSteps ?? null,
      companyId,
      contactId,
    };
  });

  // createMany doesn't accept null companyId+contactId together if both are required;
  // but both are optional in schema, so this is fine.
  await prisma.interaction.createMany({ data: interactionRows });
  console.log(`[seed] ${interactionRows.length} interactions`);

  // Reminders
  const reminderRows = REMINDER_DATA.map((r) => {
    const companyId = r.company ? companyMap.get(r.company) ?? null : null;
    const contactId = r.contact ? contactMap.get(r.contact) ?? null : null;
    const dueDate =
      r.daysOffset >= 0
        ? daysFromNowDate(r.daysOffset)
        : (() => {
            const d = new Date();
            d.setUTCDate(d.getUTCDate() + r.daysOffset);
            d.setUTCHours(9, 0, 0, 0);
            return d;
          })();
    return {
      userId,
      title: r.title,
      notes: r.notes ?? null,
      dueDate,
      completed: r.completed ?? false,
      completedAt: r.completed ? daysAgoDate(Math.abs(r.daysOffset)) : null,
      companyId,
      contactId,
    };
  });

  await prisma.reminder.createMany({ data: reminderRows });
  console.log(`[seed] ${reminderRows.length} reminders`);

  console.log(``);
  console.log(`[seed] ✓ Done. Summary:`);
  console.log(
    `       ${tagMap.size} tags · ${companyMap.size} companies · ${contactMap.size} contacts · ${interactionRows.length} interactions · ${reminderRows.length} reminders`
  );
  console.log(`       Login: ${email}`);
  console.log(`       Open:  http://localhost:3000`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
