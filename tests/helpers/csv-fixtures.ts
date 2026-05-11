export const COMPANY_CSV_VALID = `name,industry,website,phone,address,status,notes,tags
ABC Corp,FinTech,https://abc.example.com,0901234567,123 Đường ABC,ACTIVE,Đối tác chiến lược,"VIP;Lead 2026"
XYZ Ltd,Logistics,https://xyz.example.com,,Hồ Chí Minh,PROSPECT,,Lead 2026
DEF JSC,,,,,DORMANT,Cần liên hệ lại,
`;

export const COMPANY_CSV_WITH_ERRORS = `name,industry,website,phone,address,status,notes,tags
,,,,,ACTIVE,,
GHI Co,Tech,not-a-url,,,ACTIVE,,
JKL Co,Tech,,,,Active!,,
`;

export const COMPANY_CSV_DUPLICATE_IN_FILE = `name,industry,website,phone,address,status,notes,tags
ABC Corp,FinTech,,,,ACTIVE,,
abc corp,Logistics,,,,PROSPECT,,
DEF JSC,,,,,ACTIVE,,
`;

export const COMPANY_CSV_VIETNAMESE_STATUS = `name,industry,website,phone,address,status,notes,tags
ABC Corp,FinTech,,,,Hoạt động,,
XYZ Ltd,Logistics,,,,Tiềm năng,,
DEF JSC,,,,,ngủ đông,,
GHI Co,,,,,Đã mất,,
`;

export const COMPANY_CSV_BAD_HEADER = `Name,Industry,Web,Phone,Address,Status,Notes,Tags
ABC Corp,FinTech,,,,ACTIVE,,
`;

export const COMPANY_CSV_BOM = `﻿name,industry,website,phone,address,status,notes,tags
ABC Corp,FinTech,,,,ACTIVE,,
`;

export const CONTACT_CSV_VALID = `firstName,lastName,title,decisionRole,email,phone,linkedinUrl,birthday,notes,tags,primaryCompanyName
Văn A,Nguyễn,CEO,DECISION_MAKER,a@example.com,0901234567,https://linkedin.com/in/a,1985-03-15,Đối tác lâu năm,VIP,ABC Corp
Thị B,Trần,CTO,INFLUENCER,b@example.com,0907654321,,1990-07-20,,Lead,XYZ Ltd
Văn C,Lê,Director,,c@example.com,,,,,,
`;

export const CONTACT_CSV_WITH_ERRORS = `firstName,lastName,title,decisionRole,email,phone,linkedinUrl,birthday,notes,tags,primaryCompanyName
,Nguyễn,CEO,,a@example.com,,,,,,
Văn B,,CTO,,b@example.com,,,,,,
Văn C,Lê,,INVALID_ROLE,c@example.com,,,,,,
Văn D,Phạm,,,not-an-email,,,,,,
Văn E,Hoàng,,,e@example.com,,,2025-13-99,,,
`;

export const CONTACT_CSV_DUPLICATE_EMAIL = `firstName,lastName,title,decisionRole,email,phone,linkedinUrl,birthday,notes,tags,primaryCompanyName
Văn A,Nguyễn,,,a@example.com,,,,,,
Thị A,Trần,,,a@example.com,,,,,,
`;

export const CONTACT_CSV_VIETNAMESE_ROLE = `firstName,lastName,title,decisionRole,email,phone,linkedinUrl,birthday,notes,tags,primaryCompanyName
Văn A,Nguyễn,CEO,Người quyết định,a@example.com,,,,,,
Thị B,Trần,CTO,Người ảnh hưởng,b@example.com,,,,,,
Văn C,Lê,,Gác cổng,c@example.com,,,,,,
`;

export const CONTACT_CSV_MISSING_COMPANY = `firstName,lastName,title,decisionRole,email,phone,linkedinUrl,birthday,notes,tags,primaryCompanyName
Văn A,Nguyễn,CEO,,a@example.com,,,,,,Doesnotexistcompany
`;
