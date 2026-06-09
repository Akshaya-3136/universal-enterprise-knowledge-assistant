export interface PresetDocument {
  title: string;
  filename: string;
  domain: string;
  content: string;
}

export const PRESET_DOCUMENTS: PresetDocument[] = [
  {
    title: "HR Standard Onboarding Directive",
    filename: "HR-Onboarding-Rules.txt",
    domain: "HR",
    content: `UNIVERSAL ENTERPRISE CORP - HUMAN RESOURCES DIRECTIVE ON ONBOARDING (2026)

Section 1: Standard Operating Onboarding Protocols
All newly hired employees must participate in an intensive 3-day corporate alignment sequence. This covers secure credentials provisioning, cloud environment configuration, health insurance opt-ins, and a legal overview of standard confidentiality guidelines.

Section 2: Security & ID Allocations
On Day 1, the Security Operations Center (SOC) issues physical biometric badges and sets up a secondary device authenticator profile. Employees receive a standard enterprise laptop configured with threat telemetry monitors.`
  },
  {
    title: "Financial Capital Allocation & ROI Metrics",
    filename: "Fin-Fiscal-Audit-2026.txt",
    domain: "Finance",
    content: `UNIVERSAL ENTERPRISE CORP - ANNUAL CAPITAL LEDGER BUDGET REPORT

Section 1: Operating Expenditure Thresholds
The total allocation for our cloud infrastructure is strictly capped at $850,000 per fiscal half-year. Core research and development budgets have a tolerance band of ±5% of the initial $2.1M projection.

Section 2: Auditing Intervals
Every segment of the business ledger must undergo external reconciliation by authorized audit advisors. The general cutoff for final submissions is set for October 15th, 2026, leading into the formal Q3 review session.`
  },
  {
    title: "Hospital Trauma Severity Index SOP",
    filename: "Hosp-Emergency-Checklist.txt",
    domain: "Healthcare",
    content: `METROPOLITAN HOSPITAL - EMERGENCY ROOM AND TRAUMA WING TRIAGE PROTOCOL

Section 1: Patient Ingestion and Priority Queues
All incoming cases must undergo immediate triage mapping by a certified charge nurse using the 3-tier clinical severity checklist:
- Critical Care (Priority A): Life-threatening emergency. Immediate intervention. Response target: under 2 minutes.
- Urgent Care (Priority B): High-risk symptoms, intense localized pain. Target response: under 12 minutes.
- Minor Care (Priority C): Emotionally and physically stable patients. Target evaluation: under 40 minutes.`
  },
  {
    title: "High-Pressure Boiler Operational Safety",
    filename: "Mfg-Boiler-SOP.txt",
    domain: "Manufacturing",
    content: `PLANT SAFETY DIVISION - HIGH-PRESSURE BOILER OPERATIONS MANUAL

Section 1: Pressure Tolerance Standards
The plant steam generators must stay pressurized strictly within 110 PSI and 130 PSI for steady steam flow. Temperatures must never drift below 360 degrees Fahrenheit.

Section 2: Emergency Slashing Controls
In the event of an automatic safety valve rupture, the line supervisor must initiate emergency cooling by pushing the dual isolation levers on Console C. Resuming flow requires an executive safety signoff.`
  },
  {
    title: "Academic Grading & Plagiarism Policy",
    filename: "Univ-Capstone-Guidelines.txt",
    domain: "Education",
    content: `UNIVERSITY ACADEMIC COMMITTEE - ACADEMIC INTEGRITY & DISCIPLINARY SYLLABUS

Section 1: Class Grading Scale & Honor Roll
Students are graded on a 10-point scale where a score of >= 9.0 equates to Outstanding (O). A score of 8.0 - 8.9 is graded as Excellent (A+).

Section 2: Technical Integrity and Plagiarism
All capstone submissions must be scanned via our central similarity indexing software. Any paper disclosing a text overlap coefficient above 20% is disqualified, and the student will face an immediate academic integrity tribunal.`
  },
  {
    title: "Mutual Non-Disclosure Agreement (NDA)",
    filename: "Legal-NDA-Agreement.txt",
    domain: "Legal",
    content: `MUTUAL NON-DISCLOSURE AND DATA PRIVACY AGREEMENT

Section 1: Definition of Proprietary Information
Proprietary material encompasses all compiled software components, database architecture graphs, performance indices, and customer account logs exchanged between signing entities.

Section 2: Scope of Confidentiality Obligations
The host entity agrees to safeguard all disclosed material for exactly five (5) years from the initial date of disclosure. Any structural leak or unauthorized access will be arbitrated strictly under county and state jurisdictions.`
  }
];
