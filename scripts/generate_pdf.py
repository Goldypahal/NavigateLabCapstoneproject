"""
scripts/generate_pdf.py — builds the strictly ONE-PAGE project-writeup.pdf (guideline 6.2).

Fill in TEAM and LINKS below, then:   python scripts/generate_pdf.py
The script refuses to write a file longer than one page.
"""

from pathlib import Path

from fpdf import FPDF

TEAM = {
    "team": "Daaky",
    "members": "Goldy Pahal (24bai70249), Avneet Kaur (24bcy70023), Harish Soni (24bcy70112)",
    "mentor": "Saanthosh Sir",
    "institution": "Chandigarh University - AIT/CSE  |  Navigate Labs Capstone",
}
LINKS = {
    "Live app": "https://navigate-lab-capstoneproject.vercel.app",
    "GitHub": "https://github.com/Goldypahal/NavigateLabCapstoneproject",
    "Demo video": "https://drive.google.com/file/d/1fCTWkTdpzToBZM6WIhMtpKnhdkH6ic5A/view?usp=drive_link",
    "LinkedIn": "https://www.linkedin.com/feed/update/urn:li:ugcPost:7534327266546266112/",
}
# Optional: one measured line from PROMPTS.md section 5.1 once the live run exists, e.g.
# "Batching cut explanation input tokens from 19,000 to 6,000 per 15-case run with equal precision/recall."
MEASURED_RESULT = "Batching cut explanation input tokens from 19,888 to 7,528 (-62.1%) and LLM calls from 39 to 13 (-66.7%) across 15 cases with equal precision (0.952) and recall (1.0)."

OUT = Path(__file__).resolve().parent.parent / "project-writeup.pdf"
NAVY, GREY, TEAL = (20, 35, 60), (90, 90, 90), (15, 118, 110)


class OnePage(FPDF):
    pass


def heading(pdf, text):
    pdf.ln(1.2)
    pdf.set_font("Helvetica", "B", 10.5)
    pdf.set_text_color(*TEAL)
    pdf.cell(0, 5.2, text, new_x="LMARGIN", new_y="NEXT")
    pdf.set_text_color(30, 30, 30)
    pdf.set_font("Helvetica", "", 8.9)


def para(pdf, text, h=4.1):
    pdf.multi_cell(0, h, text, new_x="LMARGIN", new_y="NEXT")


def bullets(pdf, items, h=4.0):
    for it in items:
        pdf.set_x(pdf.l_margin + 2)
        pdf.multi_cell(0, h, "-  " + it, new_x="LMARGIN", new_y="NEXT")


def main():
    pdf = OnePage(orientation="P", unit="mm", format="A4")
    pdf.set_margins(14, 11, 14)
    pdf.set_auto_page_break(auto=True, margin=10)
    pdf.add_page()

    pdf.set_font("Helvetica", "B", 17)
    pdf.set_text_color(*NAVY)
    pdf.cell(0, 8, "ResourceLens - Industrial Energy & Water Loss Investigation", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("Helvetica", "", 9)
    pdf.set_text_color(*GREY)
    pdf.cell(0, 4.5, f"Problem Statement 22  |  Domain: industrial utilities / manufacturing  |  {TEAM['institution']}",
             new_x="LMARGIN", new_y="NEXT")
    pdf.cell(0, 4.5, f"Team: {TEAM['team']}  -  {TEAM['members']}  |  Mentor: {TEAM['mentor']}", new_x="LMARGIN", new_y="NEXT")
    pdf.set_draw_color(*TEAL)
    pdf.set_line_width(0.5)
    pdf.line(14, pdf.get_y() + 1.5, 196, pdf.get_y() + 1.5)
    pdf.ln(2.5)
    pdf.set_text_color(30, 30, 30)

    heading(pdf, "Industry problem")
    para(pdf, "Small and medium factories see electricity or water bills jump but cannot tell which machine, shift or "
              "habit caused it. Dashboards show the spike; nobody links it to what workers already noticed - a "
              "compressor left running, a hissing air line, a dripping cooling-tower valve - or to what it costs.")

    heading(pdf, "Proposed solution")
    para(pdf, "ResourceLens is an investigator for the plant manager. Application code computes a fair baseline "
              "(same shift, same weekday, previous 4 weeks), flags anomalies, the water balance "
              "(intake - process - discharge), the kWh/kL lost and the rupee cost. Nexus AI reads handwritten sheets and "
              "voice notes and explains each anomaly by quoting that evidence. The manager approves the actions and "
              "the next shift hears an audio briefing. Code does the maths, AI reads and links, a human decides.")

    heading(pdf, "Key features and Nexus AI technologies")
    bullets(pdf, [
        "3 inputs: meter CSV and typed notes (text), inspection-sheet photos (Nexus vision), voice notes (Nexus speech-to-text).",
        "2 outputs: prioritised, manager-approved action list (text) and shift briefing (Nexus text-to-speech).",
        "One batched Nexus LLM call per upload; every quote is verified by code against that anomaly's own evidence; "
        "no verified evidence means 'cause unknown'; numbers written by the AI are stripped.",
        "Both energy and water tracks; time-of-day tariff cost; before/after verification of fixes; charts.",
        "Security: untrusted-data delimiters, injection quarantine, fixed JSON schema, server-side key, human approval; "
        "12 injection tests across categories A-F.",
        "Evaluation: 15 cases with a planted answer key (precision, recall, evidence linkage, independent re-calculation) "
        "and Nexus usage logging for token and model comparison.",
    ])
    if MEASURED_RESULT:
        para(pdf, "Measured: " + MEASURED_RESULT)

    heading(pdf, "Application workflow")
    para(pdf, "Upload CSV + evidence  ->  code: baseline, anomalies, loss, cost  ->  code: evidence per anomaly, injection "
              "quarantine  ->  Nexus LLM: cause, status, cited quotes, uncertainty  ->  code: citation and number checks, "
              "ranking  ->  manager approve / edit / reject  ->  Nexus TTS briefing  ->  verify savings after the fix.")

    heading(pdf, "Industry impact")
    para(pdf, "Faults that workers already noticed become costed, evidence-backed work orders within a shift instead of "
              "a surprise on the monthly bill. In our simulated 8-week plant data the planted faults amount to about "
              "Rs 5,100 of avoidable electricity and Rs 16,400 of lost water. The same approach fits textiles, food "
              "processing, cold storage, hospitals and energy auditors - with no new sensors.")

    heading(pdf, "Links")
    for k, v in LINKS.items():
        pdf.set_font("Helvetica", "B", 8.9)
        pdf.cell(24, 4.3, k + ":")
        pdf.set_font("Helvetica", "", 8.9)
        pdf.cell(0, 4.3, v, new_x="LMARGIN", new_y="NEXT")

    if pdf.page_no() != 1:
        raise SystemExit("Write-up is longer than one page - shorten the text.")
    pdf.output(str(OUT))
    print(f"Wrote {OUT} (1 page)")


if __name__ == "__main__":
    main()
