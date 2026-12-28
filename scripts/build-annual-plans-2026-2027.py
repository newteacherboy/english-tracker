#!/usr/bin/env python3
"""
Builds Diji-Medu's clean, 100% branded 2026-2027 English Annual Plans dataset:
- Grades 2, 3, 5, 6, 9, 10: Türkiye Yüzyılı Maarif Modeli (Core)
- Grades 4, 7, 8, 11, 12: MEB 2018 Öğretim Programı (Normal Core)
- Grades 5, 6, 7, 8: Seçmeli İngilizce (2 saat)
- Grades 8, 11, 12: DYK (Destekleme ve Yetiştirme Kursu - LGS & YDT)
- Grades 2..12: BEP (Bireyselleştirilmiş Eğitim Programı)

All third-party names, URLs, ads, and school names are stripped and audited.
"""

import json
import os
import re

OUT_PATH = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    "ingilizce",
    "data",
    "annual-plans-2026-2027.json",
)

# 2026-2027 MEB Academic Calendar (14 Eylül 2026 - 25 Haziran 2027)
# Standard timeline slots (40 chronological slots including 4 holiday weeks)
CALENDAR = [
    {"slot": "w01", "weekNo": 1, "month": "Eylül", "dateLabel": "14–18 Eylül 2026", "start": "2026-09-14", "end": "2026-09-18", "specialDays": ["15 Temmuz Demokrasi ve Millî Birlik Günü", "İlköğretim Haftası"]},
    {"slot": "w02", "weekNo": 2, "month": "Eylül", "dateLabel": "21–25 Eylül 2026", "start": "2026-09-21", "end": "2026-09-25", "specialDays": ["26 Eylül Türk Dil Bayramı"]},
    {"slot": "w03", "weekNo": 3, "month": "Eylül", "dateLabel": "28 Eylül–2 Ekim 2026", "start": "2026-09-28", "end": "2026-10-02", "specialDays": []},
    {"slot": "w04", "weekNo": 4, "month": "Ekim", "dateLabel": "5–9 Ekim 2026", "start": "2026-10-05", "end": "2026-10-09", "specialDays": []},
    {"slot": "w05", "weekNo": 5, "month": "Ekim", "dateLabel": "12–16 Ekim 2026", "start": "2026-10-12", "end": "2026-10-16", "specialDays": []},
    {"slot": "w06", "weekNo": 6, "month": "Ekim", "dateLabel": "19–23 Ekim 2026", "start": "2026-10-19", "end": "2026-10-23", "specialDays": []},
    {"slot": "w07", "weekNo": 7, "month": "Ekim", "dateLabel": "26–30 Ekim 2026", "start": "2026-10-26", "end": "2026-10-30", "specialDays": ["29 Ekim Cumhuriyet Bayramı (Resmî Tatil)"]},
    {"slot": "w08", "weekNo": 8, "month": "Kasım", "dateLabel": "2–6 Kasım 2026", "start": "2026-11-02", "end": "2026-11-06", "specialDays": []},
    {"slot": "w09", "weekNo": 9, "month": "Kasım", "dateLabel": "9–13 Kasım 2026", "start": "2026-11-09", "end": "2026-11-13", "specialDays": ["10 Kasım Atatürk'ü Anma Günü ve Atatürk Haftası"]},
    {"slot": "b01", "weekNo": None, "month": "Kasım", "dateLabel": "16–20 Kasım 2026", "start": "2026-11-16", "end": "2026-11-20", "isHoliday": True, "holidayName": "1. Dönem Ara Tatili", "specialDays": ["20 Kasım Dünya Çocuk Hakları Günü"]},
    {"slot": "w10", "weekNo": 10, "month": "Kasım", "dateLabel": "23–27 Kasım 2026", "start": "2026-11-23", "end": "2026-11-27", "specialDays": ["24 Kasım Öğretmenler Günü"]},
    {"slot": "w11", "weekNo": 11, "month": "Aralık", "dateLabel": "30 Kasım–4 Aralık 2026", "start": "2026-11-30", "end": "2026-12-04", "specialDays": ["3 Aralık Dünya Engelliler Günü"]},
    {"slot": "w12", "weekNo": 12, "month": "Aralık", "dateLabel": "7–11 Aralık 2026", "start": "2026-12-07", "end": "2026-12-11", "specialDays": []},
    {"slot": "w13", "weekNo": 13, "month": "Aralık", "dateLabel": "14–18 Aralık 2026", "start": "2026-12-14", "end": "2026-12-18", "specialDays": ["Tutum, Yatırım ve Türk Malları Haftası (12–18 Aralık)"]},
    {"slot": "w14", "weekNo": 14, "month": "Aralık", "dateLabel": "21–25 Aralık 2026", "start": "2026-12-21", "end": "2026-12-25", "specialDays": []},
    {"slot": "w15", "weekNo": 15, "month": "Aralık", "dateLabel": "28 Aralık 2026–1 Ocak 2027", "start": "2026-12-28", "end": "2027-01-01", "specialDays": ["1 Ocak Yılbaşı (Resmî Tatil)"]},
    {"slot": "w16", "weekNo": 16, "month": "Ocak", "dateLabel": "4–8 Ocak 2027", "start": "2027-01-04", "end": "2027-01-08", "specialDays": []},
    {"slot": "w17", "weekNo": 17, "month": "Ocak", "dateLabel": "11–15 Ocak 2027", "start": "2027-01-11", "end": "2027-01-15", "specialDays": []},
    {"slot": "w18", "weekNo": 18, "month": "Ocak", "dateLabel": "18–22 Ocak 2027", "start": "2027-01-18", "end": "2027-01-22", "specialDays": ["1. Dönem Sonu / Sosyal Etkinlikler"]},
    {"slot": "s01", "weekNo": None, "month": "Ocak", "dateLabel": "25–29 Ocak 2027", "start": "2027-01-25", "end": "2027-01-29", "isHoliday": True, "holidayName": "Yarıyıl Tatili (1. Hafta)", "specialDays": []},
    {"slot": "s02", "weekNo": None, "month": "Şubat", "dateLabel": "1–5 Şubat 2027", "start": "2027-02-01", "end": "2027-02-05", "isHoliday": True, "holidayName": "Yarıyıl Tatili (2. Hafta)", "specialDays": []},
    {"slot": "w19", "weekNo": 19, "month": "Şubat", "dateLabel": "8–12 Şubat 2027", "start": "2027-02-08", "end": "2027-02-12", "specialDays": ["2. Dönem Başlangıcı"]},
    {"slot": "w20", "weekNo": 20, "month": "Şubat", "dateLabel": "15–19 Şubat 2027", "start": "2027-02-15", "end": "2027-02-19", "specialDays": []},
    {"slot": "w21", "weekNo": 21, "month": "Şubat", "dateLabel": "22–26 Şubat 2027", "start": "2027-02-22", "end": "2027-02-26", "specialDays": []},
    {"slot": "w22", "weekNo": 22, "month": "Mart", "dateLabel": "1–5 Mart 2027", "start": "2027-03-01", "end": "2027-03-05", "specialDays": []},
    {"slot": "b02", "weekNo": None, "month": "Mart", "dateLabel": "8–12 Mart 2027", "start": "2027-03-08", "end": "2027-03-12", "isHoliday": True, "holidayName": "2. Dönem Ara Tatili & Ramazan Bayramı (9–11 Mart)", "specialDays": ["12 Mart İstiklâl Marşı'nın Kabulü ve Mehmet Akif Ersoy'u Anma Günü"]},
    {"slot": "w23", "weekNo": 23, "month": "Mart", "dateLabel": "15–19 Mart 2027", "start": "2027-03-15", "end": "2027-03-19", "specialDays": ["18 Mart Çanakkale Zaferi ve Şehitler Günü", "Türk Dünyası ve Toplulukları Haftası"]},
    {"slot": "w24", "weekNo": 24, "month": "Mart", "dateLabel": "22–26 Mart 2027", "start": "2027-03-22", "end": "2027-03-26", "specialDays": []},
    {"slot": "w25", "weekNo": 25, "month": "Mart", "dateLabel": "29 Mart–2 Nisan 2027", "start": "2027-03-29", "end": "2027-04-02", "specialDays": ["Kütüphaneler Haftası"]},
    {"slot": "w26", "weekNo": 26, "month": "Nisan", "dateLabel": "5–9 Nisan 2027", "start": "2027-04-05", "end": "2027-04-09", "specialDays": []},
    {"slot": "w27", "weekNo": 27, "month": "Nisan", "dateLabel": "12–16 Nisan 2027", "start": "2027-04-12", "end": "2027-04-16", "specialDays": []},
    {"slot": "w28", "weekNo": 28, "month": "Nisan", "dateLabel": "19–23 Nisan 2027", "start": "2027-04-19", "end": "2027-04-23", "specialDays": ["23 Nisan Ulusal Egemenlik ve Çocuk Bayramı (Resmî Tatil)"]},
    {"slot": "w29", "weekNo": 29, "month": "Nisan", "dateLabel": "26–30 Nisan 2027", "start": "2027-04-26", "end": "2027-04-30", "specialDays": ["29 Nisan Kût'ül Amâre Zaferi", "1 Mayıs Emek ve Dayanışma Günü (Resmî Tatil)"]},
    {"slot": "w30", "weekNo": 30, "month": "Mayıs", "dateLabel": "3–7 Mayıs 2027", "start": "2027-05-03", "end": "2027-05-07", "specialDays": []},
    {"slot": "w31", "weekNo": 31, "month": "Mayıs", "dateLabel": "10–14 Mayıs 2027", "start": "2027-05-10", "end": "2027-05-14", "specialDays": []},
    {"slot": "w32", "weekNo": 32, "month": "Mayıs", "dateLabel": "17–21 Mayıs 2027", "start": "2027-05-17", "end": "2027-05-21", "partialHoliday": "Kurban Bayramı (16–19 Mayıs) & 19 Mayıs Atatürk'ü Anma, Gençlik ve Spor Bayramı (20–21 Mayıs ders günleri)", "specialDays": ["Kurban Bayramı (16–19 Mayıs)", "19 Mayıs Atatürk'ü Anma, Gençlik ve Spor Bayramı (Resmî Tatil)"]},
    {"slot": "w33", "weekNo": 33, "month": "Mayıs", "dateLabel": "24–28 Mayıs 2027", "start": "2027-05-24", "end": "2027-05-28", "specialDays": ["29 Mayıs İstanbul'un Fethi"]},
    {"slot": "w34", "weekNo": 34, "month": "Haziran", "dateLabel": "31 Mayıs–4 Haziran 2027", "start": "2027-05-31", "end": "2027-06-04", "specialDays": []},
    {"slot": "w35", "weekNo": 35, "month": "Haziran", "dateLabel": "7–11 Haziran 2027", "start": "2027-06-07", "end": "2027-06-11", "specialDays": []},
    {"slot": "w36", "weekNo": 36, "month": "Haziran", "dateLabel": "14–18 Haziran 2027", "start": "2027-06-14", "end": "2027-06-18", "specialDays": []},
    {"slot": "w37", "weekNo": 37, "month": "Haziran", "dateLabel": "21–25 Haziran 2027", "start": "2027-06-21", "end": "2027-06-25", "specialDays": ["Sosyal Etkinlikler Haftası / Yıl Sonu"]},
]

# Official 2026-2027 public holidays (exact dates for daily popup / push suppression!)
PUBLIC_HOLIDAY_DATES = [
    {"date": "2026-10-29", "name": "29 Ekim Cumhuriyet Bayramı"},
    {"date": "2026-11-16", "name": "1. Dönem Ara Tatili"},
    {"date": "2026-11-17", "name": "1. Dönem Ara Tatili"},
    {"date": "2026-11-18", "name": "1. Dönem Ara Tatili"},
    {"date": "2026-11-19", "name": "1. Dönem Ara Tatili"},
    {"date": "2026-11-20", "name": "1. Dönem Ara Tatili"},
    {"date": "2027-01-01", "name": "Yılbaşı"},
    {"date": "2027-01-25", "name": "Yarıyıl Tatili"},
    {"date": "2027-01-26", "name": "Yarıyıl Tatili"},
    {"date": "2027-01-27", "name": "Yarıyıl Tatili"},
    {"date": "2027-01-28", "name": "Yarıyıl Tatili"},
    {"date": "2027-01-29", "name": "Yarıyıl Tatili"},
    {"date": "2027-02-01", "name": "Yarıyıl Tatili"},
    {"date": "2027-02-02", "name": "Yarıyıl Tatili"},
    {"date": "2027-02-03", "name": "Yarıyıl Tatili"},
    {"date": "2027-02-04", "name": "Yarıyıl Tatili"},
    {"date": "2027-02-05", "name": "Yarıyıl Tatili"},
    {"date": "2027-03-08", "name": "2. Dönem Ara Tatili / Ramazan Bayramı Arefesi"},
    {"date": "2027-03-09", "name": "Ramazan Bayramı 1. Gün"},
    {"date": "2027-03-10", "name": "Ramazan Bayramı 2. Gün"},
    {"date": "2027-03-11", "name": "Ramazan Bayramı 3. Gün"},
    {"date": "2027-03-12", "name": "2. Dönem Ara Tatili"},
    {"date": "2027-04-23", "name": "23 Nisan Ulusal Egemenlik ve Çocuk Bayramı"},
    {"date": "2027-05-01", "name": "1 Mayıs Emek ve Dayanışma Günü"},
    {"date": "2027-05-16", "name": "Kurban Bayramı 1. Gün"},
    {"date": "2027-05-17", "name": "Kurban Bayramı 2. Gün"},
    {"date": "2027-05-18", "name": "Kurban Bayramı 3. Gün"},
    {"date": "2027-05-19", "name": "Kurban Bayramı 4. Gün & 19 Mayıs Atatürk'ü Anma, Gençlik ve Spor Bayramı"},
]

MAARIF_SELS = "SELS1.1 Self-Awareness, SELS1.2 Self-Regulation, SELS1.3 Self-Reflection, SELS2.1 Communication, SELS2.2 Cooperation, SELS2.3 Social Awareness, SELS3.1 Adaptability, SELS3.2 Flexibility, SELS3.3 Responsible Decision-Making"
MAARIF_VALUES = "V3 Diligence, V4 Friendship, V6 Honesty, V7 Aesthetics, V10 Modesty, V11 Independence, V12 Patience, V14 Respect, V16 Responsibility, V19 Patriotism, V20 Benevolence"
MAARIF_LITERACY = "LS1 Information Literacy, LS2 Digital Literacy, LS4 Visual Literacy, LS5 Cultural Literacy, LS6 Civic Literacy"

def make_maarif_outcomes(grade, theme_no, subthemes, codes):
    """Generates clean official Türkiye Yüzyılı Maarif Modeli outcome texts for given skill codes."""
    who = "Pupils" if grade in (2, 3) else "Students"
    templates = {
        "L1": f"ENG.{grade}.{theme_no}.L1. {who} can get ready for the listening/watching-comprehension process on \"{subthemes}\".",
        "L2": f"ENG.{grade}.{theme_no}.L2. {who} can bring information together about \"{subthemes}\" through key details while listening/watching.",
        "L3": f"ENG.{grade}.{theme_no}.L3. {who} can make meaning of / derive meaning from \"{subthemes}\" through details by listening/watching carefully.",
        "L4": f"ENG.{grade}.{theme_no}.L4. {who} can convey knowledge, experiences, thoughts, and feelings about the listening/watching process on \"{subthemes}\".",
        "P1": f"ENG.{grade}.{theme_no}.P1. {who} can select and use target phonological elements (pronunciation and intonation) accurately and naturally on \"{subthemes}\".",
        "R1": f"ENG.{grade}.{theme_no}.R1. {who} can get ready for the reading-comprehension process on \"{subthemes}\".",
        "R2": f"ENG.{grade}.{theme_no}.R2. {who} can bring information together about \"{subthemes}\" through skimming and scanning.",
        "R3": f"ENG.{grade}.{theme_no}.R3. {who} can make meaning of / derive meaning from \"{subthemes}\" by reading carefully.",
        "R4": f"ENG.{grade}.{theme_no}.R4. {who} can reflect on experiences, thoughts, and feelings related to the reading process on \"{subthemes}\".",
        "V1": f"ENG.{grade}.{theme_no}.V1. {who} can select and use target vocabulary accurately and effectively in context on \"{subthemes}\".",
        "G1": f"ENG.{grade}.{theme_no}.G1. {who} can select and use target grammatical language items accurately and effectively in context on \"{subthemes}\".",
        "W1": f"ENG.{grade}.{theme_no}.W1. {who} can prepare for writing efficiently and accurately on \"{subthemes}\".",
        "W2": f"ENG.{grade}.{theme_no}.W2. {who} can analyse and use a provided model to guide writing tasks on \"{subthemes}\".",
        "W3": f"ENG.{grade}.{theme_no}.W3. {who} can organise and construct written content on \"{subthemes}\" based on the model provided.",
        "W4": f"ENG.{grade}.{theme_no}.W4. {who} can practise writing by constructing content on \"{subthemes}\".",
        "W5": f"ENG.{grade}.{theme_no}.W5. {who} can reorganise and reconstruct information in written tasks on \"{subthemes}\".",
        "W6": f"ENG.{grade}.{theme_no}.W6. {who} can reflect on or reconstruct writing on \"{subthemes}\" to communicate effectively.",
        "W7": f"ENG.{grade}.{theme_no}.W7. {who} can reflect on experiences, thoughts, and feelings related to the writing process on \"{subthemes}\".",
        "S1": f"ENG.{grade}.{theme_no}.S1. {who} can prepare for speaking meaningfully and fluently on \"{subthemes}\".",
        "S2": f"ENG.{grade}.{theme_no}.S2. {who} can analyse and use model spoken content on \"{subthemes}\".",
        "S3": f"ENG.{grade}.{theme_no}.S3. {who} can produce meaningful and accurate spoken content on \"{subthemes}\".",
        "S4": f"ENG.{grade}.{theme_no}.S4. {who} can construct meaningful spoken content on \"{subthemes}\" through practice.",
        "S5": f"ENG.{grade}.{theme_no}.S5. {who} can reorganise and reconstruct spoken information on \"{subthemes}\" when communicating with others.",
        "S6": f"ENG.{grade}.{theme_no}.S6. {who} can reflect on experiences, thoughts, and feelings related to the speaking process on \"{subthemes}\".",
    }
    return [templates[c] for c in codes if c in templates]


def build_plan(plan_id, grade, plan_type, plan_type_label, title, hours, curriculum_note, week_map):
    """Builds a full 2026-2027 plan array aligned to CALENDAR."""
    weeks = []
    for slot in CALENDAR:
        if slot.get("isHoliday"):
            weeks.append({
                "slot": slot["slot"],
                "weekNo": None,
                "month": slot["month"],
                "dateLabel": slot["dateLabel"],
                "start": slot["start"],
                "end": slot["end"],
                "hours": 0,
                "isHoliday": True,
                "holidayName": slot["holidayName"],
                "specialDays": slot["specialDays"],
                "theme": slot["holidayName"],
                "subThemes": "",
                "outcomes": [],
                "notebookSummary": f"{slot['holidayName']} — Ders yapılmaz.",
                "vocabulary": "",
                "grammar": "",
                "activities": "",
                "assessment": "",
            })
            continue

        wno = slot["weekNo"]
        entry = week_map.get(wno, {})
        is_hol = entry.get("isHoliday", False)
        hol_name = entry.get("holidayName", slot.get("partialHoliday", ""))
        outcomes = entry.get("outcomes", [])
        theme = entry.get("theme", "Sosyal Etkinlikler / Değerlendirme")
        sub = entry.get("subThemes", "")
        nb = entry.get("notebookSummary")
        if not nb:
            if is_hol:
                nb = f"{hol_name} — Resmî Tatil."
            elif outcomes:
                codes = []
                for o in outcomes:
                    m = re.match(r"^(ENG\.\d+\.\d+\.[A-Z]+\d+|E\d+\.\d+\.[A-Z]+\d+|BEP\.\d+\.\d+|DYK\.\d+\.\d+)", o.strip())
                    if m:
                        codes.append(m.group(1))
                code_str = ", ".join(codes[:6])
                nb = f"{theme}" + (f" ({sub})" if sub else "") + (f" — Kazanımlar: {code_str}" if code_str else "")
            else:
                nb = f"{theme}" + (f" — {sub}" if sub else "")

        weeks.append({
            "slot": slot["slot"],
            "weekNo": wno,
            "month": slot["month"],
            "dateLabel": entry.get("dateLabel", slot["dateLabel"]),
            "start": slot["start"],
            "end": slot["end"],
            "hours": 0 if is_hol else entry.get("hours", hours),
            "isHoliday": is_hol,
            "holidayName": hol_name,
            "specialDays": entry.get("specialDays", slot["specialDays"]),
            "theme": theme,
            "subThemes": sub,
            "outcomes": outcomes,
            "notebookSummary": nb,
            "vocabulary": entry.get("vocabulary", ""),
            "grammar": entry.get("grammar", ""),
            "activities": entry.get("activities", ""),
            "assessment": entry.get("assessment", ""),
            "sels": entry.get("sels", ""),
            "values": entry.get("values", ""),
            "literacy": entry.get("literacy", ""),
        })

    return {
        "id": plan_id,
        "grade": grade,
        "type": plan_type,
        "typeLabel": plan_type_label,
        "title": title,
        "academicYear": "2026-2027",
        "weeklyHours": hours,
        "curriculumNote": curriculum_note,
        "weeks": weeks,
    }


def make_maarif_grade_weeks(grade, hours, themes, schedule):
    """
    schedule: list of tuples (weekNo, kind, payload)
      kind == 'orientation' | 'revision' | 'sbp' | 'social' | 'eval' | 'theme'
    """
    wmap = {}
    for item in schedule:
        wno, kind = item[0], item[1]
        if kind == "orientation":
            wmap[wno] = {
                "theme": "Orientation (Uyum Haftası)",
                "subThemes": "Tanışma, sınıf kuralları ve ders hedeflerinin tanıtılması",
                "outcomes": ["Sınıf içi tanışma, ders materyallerinin ve temel sınıf yönergelerinin tanıtılması."],
                "notebookSummary": "Orientation: Tanışma, sınıf kuralları ve 2026-2027 İngilizce dersi uyum etkinlikleri.",
                "activities": "Ice-breaking games, classroom introductions, syllabus overview.",
            }
        elif kind == "revision":
            label = item[2] if len(item) > 2 else "Revision (Genel Tekrar)"
            sub = item[3] if len(item) > 3 else "Önceki yıl temel kazanım, kelime ve dil bilgisi yapılarının tekrarı"
            wmap[wno] = {
                "theme": label,
                "subThemes": sub,
                "outcomes": [f"{label}: {sub}"],
                "notebookSummary": f"{label} — {sub}.",
                "activities": "Diagnostic warm-up tasks, vocabulary games, pair speaking review.",
            }
        elif kind == "sbp":
            wmap[wno] = {
                "theme": "Okul Temelli Planlama (School-Based Planning)",
                "subThemes": "Zümre kararı ile araştırma, gözlem, proje, okuma ve yerel etkinlikler",
                "outcomes": ["Okul temelli planlama kapsamında proje, okuma, sosyal ve kültürel dil etkinlikleri uygulanır."],
                "notebookSummary": "Okul Temelli Planlama (School-Based Planning): Proje, okuma ve uygulama etkinlikleri.",
                "activities": "Project presentations, reading circle, local cultural tasks, peer feedback.",
            }
        elif kind == "social":
            wmap[wno] = {
                "theme": "Sosyal Etkinlikler (Social Activities)",
                "subThemes": "Yıl sonu değerlendirme, dil oyunları ve sosyal etkinlikler",
                "outcomes": ["Yıl sonu portfolyo paylaşımı, İngilizce şarkı/drama/oyun ve sosyal etkinlikler."],
                "notebookSummary": "Sosyal Etkinlikler Haftası — Yıl sonu değerlendirme ve sınıf içi etkinlikler.",
                "activities": "End-of-year games, mini drama, portfolio showcase.",
            }
        elif kind == "theme":
            tno, codes = item[2], item[3]
            extra_note = item[4] if len(item) > 4 else ""
            th = themes[tno]
            outs = make_maarif_outcomes(grade, tno, th["sub"], codes)
            if extra_note:
                outs = [extra_note] + outs
            wmap[wno] = {
                "theme": f"Theme {tno}: {th['name']}",
                "subThemes": th["sub"],
                "outcomes": outs,
                "vocabulary": th["vocab"],
                "grammar": th["grammar"],
                "activities": th["perf"],
                "assessment": th["perf"],
                "sels": MAARIF_SELS,
                "values": MAARIF_VALUES,
                "literacy": MAARIF_LITERACY,
            }
    return wmap


# Official MEB 2018 Functions (İşlevler) for non-Maarif grades (4, 7, 8, 11, 12)
# Used directly in Sınıf Defterine Yazılacak (notebookSummary)
NON_MAARIF_FUNCTIONS = {
    4: {
        1: ["Asking for permission", "Making simple requests", "Telling someone what to do", "Naming numbers (1–50)"],
        2: ["Identifying countries and nationalities", "Talking about locations of cities"],
        3: ["Expressing ability and inability", "Talking about possessions (Making simple inquiries)"],
        4: ["Expressing likes and dislikes", "Making simple inquiries", "Asking for clarification"],
        5: ["Talking about daily routines", "Making simple inquiries", "Telling the time and days"],
        6: ["Giving and responding to simple instructions", "Making simple inquiries", "Talking about locations"],
        7: ["Describing what people do and expressing what people like", "Making inquiries"],
        8: ["Describing the weather (Expressing basic needs)", "Making simple requests", "Naming the seasons of the year"],
        9: ["Describing people (Making simple inquiries)", "Talking about possessions"],
        10: ["Making offers", "Expressing basic needs and feelings", "Making simple inquiries"],
    },
    7: {
        1: ["Describing characters/people (Making simple inquiries)", "Making simple comparisons (Giving explanations/reasons)"],
        2: ["Talking about routines and daily activities", "Describing what people do regularly (Giving explanations and reasons)"],
        3: ["Talking about past events (Making simple inquiries)", "Telling the time, days and dates"],
        4: ["Describing the frequency of actions", "Making simple inquiries", "Making simple suggestions", "Talking about past events (Giving explanations/reasons)"],
        5: ["Describing what people do regularly", "Expressing preferences", "Stating personal opinions", "Talking about past events"],
        6: ["Making simple suggestions (Accepting and refusing)", "Making arrangements and sequencing the actions", "Expressing needs and quantity"],
        7: ["Making predictions"],
        8: ["Giving explanations/reasons"],
        9: ["Describing simple processes", "Expressing obligation", "Giving explanations/reasons"],
        10: ["Making simple comparisons", "Talking about past events", "Making simple inquiries"],
    },
    8: {
        1: ["Accepting and refusing", "Apologizing", "Giving explanations and reasons", "Making simple inquiries"],
        2: ["Expressing likes and dislikes", "Expressing preferences", "Stating personal opinions (Making simple inquiries)"],
        3: ["Describing simple processes", "Expressing preferences", "Making simple inquiries"],
        4: ["Following phone conversations", "Stating decisions taken at the time of speaking"],
        5: ["Accepting and refusing / Making excuses", "Asking for clarification"],
        6: ["Expressing preferences / Giving explanations and reasons", "Making comparisons"],
        7: ["Describing places", "Expressing preferences", "Giving explanations/reasons", "Making comparisons"],
        8: ["Expressing likes and dislikes", "Expressing obligation", "Expressing responsibilities"],
        9: ["Describing the actions happening currently", "Talking about past events"],
        10: ["Making predictions about the future (Giving reasons and results)"],
    },
    11: {
        1: ["Making plans and predictions", "Making an appointment", "Talking on the phone"],
        2: ["Expressing likes, dislikes and interests", "Expressing preferences", "Talking about present and past abilities"],
        3: ["Describing events happening at the same time in the past", "Explaining people's habits in the past"],
        4: ["Describing places, people, and events in the past", "Ordering events", "Talking about personal experiences in the past"],
        5: ["Expressing wishes and regrets for past events", "Talking about unreal past events"],
        6: ["Expressing degrees of certainty in the past", "Expressing the criticism for the events in the past"],
        7: ["Talking about landmarks and monuments", "Describing cities and historic sites", "Asking for and giving more detailed information"],
        8: ["Reporting news", "Making an interview", "Talking about sports"],
        9: ["Describing events, places and people", "Asking for and giving clarification"],
        10: ["Expressing opinions", "Exchanging ideas", "Making comments"],
    },
    12: {
        1: ["Expressing opinion (agreeing, disagreeing, etc.)", "Expressing preferences"],
        2: ["Describing personal features", "Making conclusions", "Stating reasons"],
        3: ["Expressing ideas on human rights (gender equality, children's rights)", "Making suggestions", "Discussing problems"],
        4: ["Making predictions", "Expressing degrees of certainty and uncertainty", "Receiving instructions about cyber games"],
        5: ["Describing mood", "Making suggestions to change negative mood", "Following and giving instructions"],
        6: ["Making requests", "Accepting and declining requests", "Asking for and responding to favors"],
        7: ["Narrating a past event / experience", "Talking about sequential actions"],
        8: ["Describing problems", "Making complaints", "Offering solutions"],
        9: ["Talking about things needed to be done", "Asking and answering questions in interviews"],
        10: ["Talking about wishes and regrets", "Apologizing", "Giving explanations"],
    },
}


def pick_week_function_text(grade, unit_no, step_idx, total_steps):
    """Picks the exact official MEB Function heading(s) for a specific week within a unit."""
    funcs = NON_MAARIF_FUNCTIONS.get(grade, {}).get(unit_no, [])
    if not funcs:
        return ""
    if len(funcs) == 1:
        return funcs[0]
    if total_steps <= 1:
        return " · ".join(funcs)
    # Distribute functions evenly across the unit's weeks
    if len(funcs) >= total_steps:
        start = (step_idx * len(funcs)) // total_steps
        end = ((step_idx + 1) * len(funcs)) // total_steps
        chunk = funcs[start:max(start + 1, end)]
        return " · ".join(chunk)
    # More weeks than functions: assign 1 per week, last week consolidates all
    if step_idx < len(funcs):
        return funcs[step_idx]
    return " · ".join(funcs)


def make_normal_grade_weeks(grade, hours, units, week_assignments):
    """
    week_assignments: list of (wno, unit_no_or_special)
    """
    # Count how many weeks belong to each unit so we can distribute Functions cleanly
    unit_weeks = {}
    for wno, u in week_assignments:
        if isinstance(u, int):
            unit_weeks.setdefault(u, []).append(wno)

    prefix = "Theme" if grade in (11, 12) else "Unit"
    wmap = {}
    for item in week_assignments:
        wno, u = item[0], item[1]
        if u == "social":
            wmap[wno] = {
                "theme": "Sosyal Etkinlikler (Social Activities)",
                "subThemes": "Dönem sonu sosyal etkinlikler ve genel tekrar",
                "outcomes": ["Dönem sonu sosyal etkinlikler, İngilizce oyunlar ve genel değerlendirme."],
                "notebookSummary": "Sosyal Etkinlikler Haftası — Genel tekrar ve sınıf içi dil oyunları.",
                "activities": "Vocabulary games, drama, songs, end-of-term review.",
            }
        elif u == "holiday_eid":
            wmap[wno] = {
                "isHoliday": True,
                "holidayName": "Kurban Bayramı (16–19 Mayıs) & 19 Mayıs Atatürk'ü Anma, Gençlik ve Spor Bayramı",
                "theme": "Kurban Bayramı & 19 Mayıs Tatili",
                "subThemes": "Resmî Tatil",
                "outcomes": [],
                "notebookSummary": "Kurban Bayramı (16–19 Mayıs) ve 19 Mayıs Atatürk'ü Anma, Gençlik ve Spor Bayramı — Resmî Tatil.",
            }
        else:
            unit = units[u]
            w_list = unit_weeks.get(u, [wno])
            step_idx = w_list.index(wno) if wno in w_list else 0
            func_text = pick_week_function_text(grade, u, step_idx, len(w_list))
            nb_text = f"{prefix} {u}: {unit['name']} — {func_text}" if func_text else f"{prefix} {u}: {unit['name']} — {unit['sub']}"
            wmap[wno] = {
                "theme": f"{prefix} {u}: {unit['name']}",
                "subThemes": func_text or unit["sub"],
                "outcomes": unit["outcomes"],
                "notebookSummary": nb_text,
                "vocabulary": unit["vocab"],
                "grammar": unit["grammar"],
                "activities": unit["activities"],
                "assessment": unit.get("assessment", "Sınıf içi katılım, çalışma kâğıdı ve performans değerlendirmesi."),
            }
    return wmap


# ============================================================================
# 1. GRADE 2 (MAARİF MODELİ - 2 SAAT)
# ============================================================================
G2_THEMES = {
    1: {
        "name": "School Life",
        "sub": "Greetings and introductions at school; people and places at school; days of the week; national days and celebrations",
        "vocab": "teacher, pupil, headmaster/headmistress, friend, boy, girl, kid, classroom, lunch hall, canteen, library, sports hall, garden, playground, teacher's room, Monday–Sunday",
        "grammar": "To be (present): What's this? Who's she/he? Where is she? What's your name? What day is it today?; Imperatives: Come here, please.; Personal pronouns (I, you, he, she, it, we, they); Preposition: in",
        "perf": "Performance Assignment: Draw a school picture or make a cardboard model with people and places, label words and present (show-and-tell).",
    },
    2: {
        "name": "Classroom Life",
        "sub": "Classroom instructions and language; classroom furniture, devices and objects; colours; numbers 1–20",
        "vocab": "desk, table, smart board, whiteboard, chair, bookcase, clock, pencil, rubber/eraser, notebook, book, crayon, pencil case, sharpener, glue, scissors, computer, tablet, red, white, black, pink, blue, purple, yellow, brown, green, orange, 1–20",
        "grammar": "To be (present): What's it? What colour is it? How many chairs?; Possessive adjectives (my, his, her, its, our, your, their); Can for permission: Can I go outside / to the bathroom?",
        "perf": "Performance Assignment: Draw a classroom picture or make a cardboard/3D model of classroom furniture and objects and present it.",
    },
    3: {
        "name": "Personal Life",
        "sub": "Parts of the body and physical features; clothes; days of the week, ages and birthdays; weather conditions",
        "vocab": "body, leg, hand, arm, head, face, ear, eye, nose, mouth, hair, big, short, long, small, tall, blond, dark, shirt, T-shirt, trousers, dress, coat, shoes, hat, scarf, glasses, gloves, umbrella, cold, hot, raining, snowing, birthday, gift",
        "grammar": "To be (present): How old are you? Is she tall? How's the weather?; Have got / Has got: What have you got? How many ears have you got?; Articles (a/an); Preposition: on",
        "perf": "Performance Assignment: Draw a body picture or make a sweet monster character sticking body parts, copy words and do a show-and-tell.",
    },
    4: {
        "name": "Family Life",
        "sub": "Family members and family members' physical appearances and physical features",
        "vocab": "family, father, mother, sister, brother, grandfather, grandmother, baby, son, daughter, friend, mum, dad, nice, beautiful, blond, tall, short, handsome",
        "grammar": "To be (present): Who is he/she? He is my father.; Have/has got: My mother has got blue eyes. She has got blue eyes.",
        "perf": "Performance Assignment: Prepare a family fact file / avatar presentation describing family members and their physical features.",
    },
    5: {
        "name": "Homes & Houses & Neighbourhoods",
        "sub": "Parts, rooms and furniture in the house; pets in the house",
        "vocab": "bedroom, bathroom, sitting-room/living room, kitchen, garden, dining room, balcony, doorbell, dollhouse, bed, sofa, coffee table, pet, dog, cat, rabbit, bird, goldfish, tail, whiskers, claw, paw, beak",
        "grammar": "Have got / Has got: We've got a house / two pets.; To be (present): Where is the bed/cat? It is in the bedroom/kitchen.; There is / There are: There are five cats in the sitting room.",
        "perf": "Performance Assignment: Present a cardboard or digital model of a house, its rooms, furniture, and pets.",
    },
    6: {
        "name": "Life in the City & The World",
        "sub": "Basic food types, items, and meals",
        "vocab": "water, milk, ayran, tea, coffee, tomatoes, bananas, apples, oranges, pears, strawberries, grapes, cherries, potatoes, carrots, beans, peppers, lettuce, cucumbers, spinach, chicken, fish, bread, meat, eggs",
        "grammar": "Simple Present Tense (chunks): Do you like bread? Yes, I do. / No, I don't.; There is / There are (countable): Is there a banana? Are there any bananas?; Can for requests: Can I have bread?; Quantifier: some",
        "perf": "Performance Assignment: Record or act out an interview with a classmate/family member about food preferences using pictures or realia.",
    },
}

G2_SCHEDULE = [
    (1, "orientation"),
    (2, "theme", 1, ["L1", "L2", "L3", "L4"]),
    (3, "theme", 1, ["P1", "R1", "R2", "R3"]),
    (4, "theme", 1, ["R4", "V1", "G1", "W1"]),
    (5, "theme", 1, ["W2", "W3", "W4", "W5"]),
    (6, "theme", 1, ["W6", "S1", "S2", "S3"]),
    (7, "theme", 1, ["S4", "S5", "S6"]),
    (8, "sbp"),
    (9, "theme", 2, ["L1", "L2", "L3", "L4", "P1"]),
    (10, "theme", 2, ["R1", "R2", "R3", "R4", "V1"]),
    (11, "theme", 2, ["G1", "W1", "W2", "W3", "W4"]),
    (12, "theme", 2, ["W5", "W6", "S1", "S2"]),
    (13, "theme", 2, ["S3", "S4", "S5", "S6"]),
    (14, "theme", 3, ["L1", "L2", "L3", "L4", "P1"]),
    (15, "theme", 3, ["R1", "R2", "R3", "R4", "V1"]),
    (16, "theme", 3, ["G1", "W1", "W2", "W3", "W4"]),
    (17, "theme", 3, ["W5", "W6", "S1", "S2"]),
    (18, "social"),
    (19, "theme", 3, ["S3", "S4", "S5", "S6"]),
    (20, "theme", 4, ["L1", "L2", "L3", "L4", "P1"]),
    (21, "theme", 4, ["R1", "R2", "R3", "R4", "V1"]),
    (22, "theme", 4, ["G1", "W1", "W2", "W3", "W4"]),
    (23, "theme", 4, ["W5", "W6", "S1", "S2"]),
    (24, "theme", 4, ["S3", "S4", "S5", "S6"]),
    (25, "theme", 5, ["L1", "L2", "L3", "L4", "P1"]),
    (26, "theme", 5, ["R1", "R2", "R3", "R4", "V1"]),
    (27, "theme", 5, ["G1", "W1", "W2", "W3", "W4"]),
    (28, "theme", 5, ["W5", "W6", "S1", "S2"]),
    (29, "theme", 5, ["S3", "S4", "S5", "S6"]),
    (30, "theme", 6, ["L1", "L2", "L3", "L4"]),
    (31, "theme", 6, ["P1", "R1", "R2", "R3"]),
    (32, "theme", 6, ["R4", "V1", "G1", "W1"]),
    (33, "sbp"),
    (34, "theme", 6, ["W2", "W3", "W4", "W5"]),
    (35, "theme", 6, ["W6", "S1", "S2", "S3"]),
    (36, "theme", 6, ["S4", "S5", "S6"]),
    (37, "social"),
]

# ============================================================================
# 2. GRADE 3 (MAARİF MODELİ - 2 SAAT)
# ============================================================================
G3_THEMES = {
    1: {
        "name": "School Life",
        "sub": "Greetings and introductions at school; people and places at school; months of the year; ages and birthday celebrations; national days and celebrations",
        "vocab": "classmate, librarian, school nurse, headteacher, caretaker, art room, music room, meeting room, office, sports field, corridor, gym, birthday party, candle, cake, balloon, gift, January–December",
        "grammar": "To be (present): Who is this? Where is Daphne? What month is it? How old are you? When is your birthday?; There is / There are; Must / mustn't (rules); Prepositions (in, on, at); this/that",
        "perf": "Performance Assignment: Write and design a school diary page with photos/drawings about people, places and routines at school and present it.",
    },
    2: {
        "name": "Classroom Life",
        "sub": "Classroom instructions and language; classroom furniture, objects, and devices; school subjects; seasons of the year; numbers 20–50",
        "vocab": "teacher's desk, bookshelf, locker, pen, ruler, coursebook, workbook, map, school bag, paintbrush, bin, duster, keyboard, mouse, microphone, Life Study, Maths, Turkish, English, Music, PE, dark/light colours, sunny, raining, snowing, warm, windy, 20–50",
        "grammar": "To be (present): What time is it? What lesson is it now? How's the weather?; Countable nouns (singular/plural); There is / There are; How many...?; Have got / Has got; Possessive adjectives",
        "perf": "Performance Assignment: Design a Picture Dictionary titled 'Classroom Life' with drawings and example sentences, presenting 5–7 words to the class.",
    },
    3: {
        "name": "Personal Life",
        "sub": "Parts of the body and physical features; personal characters; weather conditions; clothing according to seasons; preferences for clothing",
        "vocab": "foot/feet, back, tooth/teeth, chin, eyelash, eyebrow, blond, curly, straight, strong, weak, handsome, hardworking, lazy, sweatshirt, jumper/sweater, jeans, skirt, dress, jacket, coat, uniform, boots, shoes, necklace, sunglasses, socks",
        "grammar": "To be: What does she look like?; Have got / Has got; Like / dislike / love / hate; Possessive 's (Whose dress is this?); Present Progressive: What are you wearing today?; some/any",
        "perf": "Performance Assignment: Create a 'Personal Life' mini-booklet covering physical features, clothing preferences, and birthday celebrations.",
    },
    4: {
        "name": "Family Life",
        "sub": "Family members; ages of family members; daily routines and chores of family members; hobbies and abilities of family members",
        "vocab": "cousin, aunt, uncle, parent, grandparent, grandson, granddaughter, wake up, wash face, brush teeth, have breakfast/lunch/dinner, do homework, swim, play basketball/guitar/chess, cook, clean, iron, wash the dishes, make the bed, take out the trash",
        "grammar": "To be (present): How old is your mother?; Simple Present Tense: What does she do every morning?; Can / can't (ability); Could (polite requests); How often? (always, often, sometimes, never)",
        "perf": "Performance Assignment: Prepare a 'Family Life' project/family tree sharing family members' routines, hobbies, and chores.",
    },
    5: {
        "name": "Homes & Houses & The Neighbourhood",
        "sub": "Life in the countryside; farmhouses and farm animals; activities and chores on a farm",
        "vocab": "cow, donkey, chicken, goat, horse, sheep, duck, turkey, rabbit, farmhouse, cottage, barn, village, farm, field, tractor, grass, plant, feed animals, water plants, milk cows, collect eggs",
        "grammar": "There is / There are: What is there on your farm? How many cows are there?; Simple Present Tense (farm routines); Present Progressive Tense: What is the farmer doing now?",
        "perf": "Performance Assignment: Create an illustrated brochure about life in the countryside, farmhouses, farm animals, and daily farm chores.",
    },
    6: {
        "name": "Life in the City & The World",
        "sub": "Food items and meals, eating outside and ordering food",
        "vocab": "breakfast, lunch, dinner, water, milk, tea, bread, fruit juice, cheese, cake, butter, pasta, soup, rice, salad, sandwich, pancake, toast, olive, fast food, takeaway, restaurant, café, bill, waiter, waitress, order",
        "grammar": "Simple Present Tense: What do you want? I want some salad, please.; Will (spontaneous decisions): I'll take some fruit.; Can (requests): Can I have some soup?; Have got / Has got with some/any",
        "perf": "Performance Assignment: Design a restaurant/café menu categorized by meals and act out ordering food as waiter/waitress and customer.",
    },
}

G3_SCHEDULE = [
    (1, "orientation"),
    (2, "revision", "Revision 1", "2. sınıf temel kelime, selamlaşma ve sınıf içi ifadelerinin tekrarı"),
    (3, "revision", "Revision 2", "2. sınıf temel dil kalıpları ve iletişim etkinliklerinin tekrarı"),
    (4, "theme", 1, ["L1", "L2", "L3", "L4", "P1", "R1"]),
    (5, "theme", 1, ["R2", "R3", "R4", "V1", "G1", "W1"]),
    (6, "theme", 1, ["W2", "W3", "W4", "W5", "W6", "S1"]),
    (7, "theme", 1, ["S2", "S3", "S4", "S5", "S6"]),
    (8, "sbp"),
    (9, "theme", 2, ["L1", "L2", "L3", "L4", "P1"]),
    (10, "theme", 2, ["R1", "R2", "R3", "R4", "V1"]),
    (11, "theme", 2, ["G1", "W1", "W2", "W3", "W4"]),
    (12, "theme", 2, ["W5", "W6", "S1", "S2"]),
    (13, "theme", 2, ["S3", "S4", "S5", "S6"]),
    (14, "theme", 3, ["L1", "L2", "L3", "L4", "P1"]),
    (15, "theme", 3, ["R1", "R2", "R3", "R4", "V1"]),
    (16, "theme", 3, ["G1", "W1", "W2", "W3", "W4"]),
    (17, "theme", 3, ["W5", "W6", "S1", "S2"]),
    (18, "theme", 3, ["S3", "S4", "S5", "S6"]),
    (19, "theme", 4, ["L1", "L2", "L3", "L4"]),
    (20, "theme", 4, ["P1", "R1", "R2", "R3"]),
    (21, "theme", 4, ["R4", "V1", "G1", "W1"]),
    (22, "theme", 4, ["W2", "W3", "W4", "W5"]),
    (23, "theme", 4, ["W6", "S1", "S2", "S3"]),
    (24, "theme", 4, ["S4", "S5", "S6"]),
    (25, "theme", 5, ["L1", "L2", "L3", "L4"]),
    (26, "theme", 5, ["P1", "R1", "R2", "R3"]),
    (27, "theme", 5, ["R4", "V1", "G1", "W1"]),
    (28, "theme", 5, ["W2", "W3", "W4", "W5"]),
    (29, "theme", 5, ["W6", "S1", "S2", "S3"]),
    (30, "theme", 5, ["S4", "S5", "S6"]),
    (31, "theme", 6, ["L1", "L2", "L3", "L4", "P1"]),
    (32, "theme", 6, ["R1", "R2", "R3", "R4", "V1"]),
    (33, "sbp"),
    (34, "theme", 6, ["G1", "W1", "W2", "W3", "W4"]),
    (35, "theme", 6, ["W5", "W6", "S1", "S2"]),
    (36, "theme", 6, ["S3", "S4", "S5", "S6"]),
    (37, "social"),
]

# ============================================================================
# 3. GRADE 4 (NORMAL / 2018 - 2 SAAT)
# ============================================================================
G4_UNITS = {
    1: {
        "name": "Classroom Rules",
        "sub": "Asking for permission, making simple requests, classroom instructions, numbers 1–50",
        "vocab": "eraser, join, leave, pencil case, pencil sharpener, ruler, stay, take, turn on/off, numbers 1–50",
        "grammar": "Can/May I come in/go out?; Give me the book, please.; Be quiet, Clean the board, Open/close the door, please.",
        "outcomes": [
            "E4.1.L1. Students will be able to understand short and clear utterances about requests.",
            "E4.1.L2. Students will be able to understand short and clear utterances about permission.",
            "E4.1.L3. Students will be able to recognize simple classroom instructions.",
            "E4.1.L4. Students will be able to recognize numbers from one to fifty.",
            "E4.1.S1. Students will be able to interact with classmates through asking for and giving permission.",
            "E4.1.S2. Students will be able to make requests by using simple utterances.",
            "E4.1.S3. Students will be able to give and respond to simple instructions verbally.",
            "E4.1.S4. Students will be able to count up to fifty.",
        ],
        "activities": "Visual dictionary, simple puppets for permission dialogues, classroom rules poster.",
    },
    2: {
        "name": "Nationality",
        "sub": "Identifying countries and nationalities, talking about locations of cities",
        "vocab": "America/American, Britain/British, Germany/German, Iran/Iranian, Iraq/Iraqi, Japan/Japanese, Pakistan/Pakistani, Russia/Russian, Türkiye/Turkish, north, south, east, west",
        "grammar": "Where are you from? I am from Türkiye. Is s/he from Japan? Where is Samsun? It's in the north.",
        "outcomes": [
            "E4.2.L1. Students will be able to recognize information about other people.",
            "E4.2.L2. Students will be able to identify different people's nationalities.",
            "E4.2.S1. Students will be able to talk about nations and nationalities.",
            "E4.2.S2. Students will be able to talk about locations of cities.",
        ],
        "activities": "Finger puppets of different nationalities, short country/city map dialogues.",
    },
    3: {
        "name": "Cartoon Characters",
        "sub": "Expressing ability and inability, talking about possessions",
        "vocab": "carry, catch, climb a tree, dive, do puzzles, drive, jump, fly, play the guitar/piano, ride a horse, speak, take pictures",
        "grammar": "Can / can't: Can you play the piano? S/he can ride a bike, but I can't.; Possessives: Whose bike is this? This is my/his/Ahmet's bike.",
        "outcomes": [
            "E4.3.L1. Students will be able to get the main idea of a simple oral text about abilities.",
            "E4.3.L2. Students will be able to recognize possessions of others in a clear, short oral text.",
            "E4.3.S1. Students will be able to talk about their own and others' possessions.",
            "E4.3.S2. Students will be able to deliver a simple, brief speech about abilities.",
        ],
        "activities": "Hero puppets describing abilities, expanding visual dictionary, matching games.",
    },
    4: {
        "name": "Free Time",
        "sub": "Expressing likes and dislikes, making simple inquiries, asking for clarification",
        "vocab": "coloring book, drawing, flying a kite, playing chess/table tennis/football, reading comics, riding a bike, watching cartoons, swimming, learning English",
        "grammar": "I like reading/swimming. I dislike playing chess. Do you like dancing? Can you say that again, please? Pardon me?",
        "outcomes": [
            "E4.4.L1. Students will be able to understand the general information in an oral text about likes and dislikes.",
            "E4.4.S1. Students will be able to talk about their likes and dislikes.",
            "E4.4.S2. Students will be able to engage in simple conversations about likes and dislikes.",
            "E4.4.S3. Students will be able to ask for clarification in conversations.",
        ],
        "activities": "'Find Someone Who' questionnaire, classroom hobbies chart, visual dictionary.",
    },
    5: {
        "name": "My Day",
        "sub": "Talking about daily routines, telling the time and days of the week",
        "vocab": "do homework, get dressed, go shopping, go to the playground/school/bed, have a shower, have breakfast/lunch/dinner, meet friends, wake up, wash, days of the week",
        "grammar": "What do you do at noon / in the afternoon? I wake up in the morning. What time is it? It's 7 o'clock.",
        "outcomes": [
            "E4.5.L1. Students will be able to understand general and specific information in a short oral text about daily routines.",
            "E4.5.L2. Students will be able to recognize the time in a short oral text.",
            "E4.5.S1. Students will be able to talk about their daily routines.",
            "E4.5.S2. Students will be able to talk about the time.",
        ],
        "activities": "Daily timetable poster presentation, craft clock activity.",
    },
    6: {
        "name": "Fun with Science",
        "sub": "Giving and responding to simple instructions, talking about locations",
        "vocab": "box, brush, cover, cup, cut, experiment, fold, freeze, melt, mix, plant, science, scientist, shake, water",
        "grammar": "Imperatives: Plant it. Water it. Cut/Fold the paper. Don't cut it now!; Prepositions of place: Where is the brush? In front of, behind, near.",
        "outcomes": [
            "E4.6.L1. Students will be able to understand and follow simple instructions.",
            "E4.6.L2. Students will be able to recognize phrases/descriptions about locations.",
            "E4.6.S1. Students will be able to give short and basic instructions.",
            "E4.6.S2. Students will be able to talk about locations of objects.",
            "E4.6.S3. Students will be able to ask and answer simple clarification questions.",
        ],
        "activities": "Simple science experiment steps poster, visual dictionary.",
    },
    7: {
        "name": "Jobs",
        "sub": "Describing what people do, workplaces, and what people like",
        "vocab": "actor/actress, businessman, chef, dancer, doctor, farmer, fireman, nurse, pilot, policeman/policewoman, singer, teacher, vet, waiter, writer",
        "grammar": "What is your job? I'm a doctor. I work at a hospital. What does s/he do? Where does s/he work?",
        "outcomes": [
            "E4.7.L1. Students will be able to identify other people's jobs and likes in a short, simple oral text.",
            "E4.7.S1. Students will be able to talk about other people's jobs and likes in simple conversations.",
        ],
        "activities": "Jobs & workplaces poster, parents' jobs photo poster, puppets.",
    },
    8: {
        "name": "My Clothes",
        "sub": "Describing the weather, seasons, clothes, and making simple borrowing requests",
        "vocab": "autumn/fall, spring, summer, winter, boot, dress, glove, hat, jeans, shoe, skirt, sock, sunglasses, trousers, borrow, put on, wear",
        "grammar": "What's the weather like? It's rainy/windy/cold/snowy. Put on your coat. Can I borrow your umbrella? Here you are.",
        "outcomes": [
            "E4.8.L1. Students will be able to understand short oral texts about weather conditions and clothing.",
            "E4.8.L2. Students will be able to recognize the names of the seasons and clothes.",
            "E4.8.S1. Students will be able to describe the weather conditions.",
            "E4.8.S2. Students will be able to name the seasons.",
            "E4.8.S3. Students will be able to ask and answer simple questions about weather and clothing.",
            "E4.8.S4. Students will be able to make simple requests about borrowing.",
        ],
        "activities": "Seasonal weather & clothes chart, seasonal clothes puppets.",
    },
    9: {
        "name": "My Friends",
        "sub": "Describing people's physical appearances and possessions",
        "vocab": "bald, beard, beautiful, blonde, curly, dark, straight, wavy, handsome, headscarf, moustache, short, tall, slim, thin, young, middle-aged, old",
        "grammar": "What does s/he look like? She is tall and slim. Does s/he have blonde hair? I have brown hair. My/your hair is short.",
        "outcomes": [
            "E4.9.L1. Students will be able to understand the main point in short messages describing people.",
            "E4.9.L2. Students will be able to understand short oral texts about possessions.",
            "E4.9.S1. Students will be able to describe their friends and other people.",
            "E4.9.S2. Students will be able to ask and answer questions about physical characteristics.",
            "E4.9.S3. Students will be able to talk about possessions.",
        ],
        "activities": "Friend/family description poster, pair 'describe and draw' game.",
    },
    10: {
        "name": "Food and Drinks",
        "sub": "Making offers, expressing basic needs and feelings (hungry/thirsty)",
        "vocab": "bread, butter, cheese, coffee, cupcake, fish and chips, honey, lemonade, marmalade, milk, olive, pasta, salad, soup, tea, yoghurt",
        "grammar": "Do you want / Would you like a sandwich? What/How about an apple? I want some milk, please. Are you hungry/thirsty?",
        "outcomes": [
            "E4.10.L1. Students will be able to recognize simple words and phrases about food and drinks.",
            "E4.10.L2. Students will be able to understand offers about basic needs.",
            "E4.10.L3. Students will be able to identify others' needs and feelings in simple oral texts.",
            "E4.10.S1. Students will be able to talk about their basic needs and feelings.",
            "E4.10.S2. Students will be able to express others' feelings and needs.",
        ],
        "activities": "Imaginary restaurant menu design, complete visual dictionary.",
    },
}

G4_ASSIGN = [
    (1, 1), (2, 1), (3, 1), (4, 1),
    (5, 2), (6, 2), (7, 2),
    (8, 3), (9, 3), (10, 3), (11, 3),
    (12, 4), (13, 4), (14, 4),
    (15, 5), (16, 5), (17, 5), (18, "social"),
    (19, 6), (20, 6), (21, 6),
    (22, 7), (23, 7), (24, 7),
    (25, 8), (26, 8), (27, 8),
    (28, 9), (29, 9), (30, 9), (31, 9),
    (32, "holiday_eid"),
    (33, 10), (34, 10), (35, 10), (36, 10), (37, "social"),
]

# ============================================================================
# 4. GRADE 5 (MAARİF MODELİ - 3 SAAT) & 5. SINIF SEÇMELİ (2 SAAT)
# ============================================================================
G5_THEMES = {
    1: {
        "name": "School Life",
        "sub": "People, places and rules at school; school clubs; countries; national days and celebrations",
        "vocab": "department, gate, uniform, lab, sports field, secretary, coach, canteen, library, notice board, drama/maths/technology/art/music/sports/chess/science/film club, Türkiye, USA, UK, Canada, Australia, France, Italy, Spain, Japan, Azerbaijan",
        "grammar": "Simple Present Tense (Do you like + -ing?); Mustn't & Can't (prohibition); To be (present); Wh- questions (who, what); a/an/the; Imperatives; Personal pronouns",
        "perf": "Performance Assignment: Create a colourful poster about a fictional international school (staff, places, 3 rules, 2 school clubs).",
    },
    2: {
        "name": "Classroom Life",
        "sub": "Classroom rules and language; school subjects; timetables; classroom objects; days of the week; time; numbers 50–100",
        "vocab": "rubbish bin, smartboard, poster, bookshelf, rubber/eraser, dictionary, board marker, Maths, Turkish, Science, Social Studies, English, Art, Music, PE, IT, Drama, timetable, half past, quarter, o'clock, 50–100",
        "grammar": "Simple Present Tense; There is / There are; Object pronouns (me, you, him, her, us, them); Telling the time (What time is it? / What time does English start?)",
        "perf": "Performance Assignment: Create and present a 'Dream Classroom' poster with a lesson schedule and classroom rules.",
    },
    3: {
        "name": "Personal Life",
        "sub": "Basic body parts and physical features; clothes; daily routines and activities",
        "vocab": "neck, finger, arm, eye, face, foot, hair, hand, head, nose, tooth/teeth, tall, short, curly, straight, wavy, belt, trousers, ring, boots, cap, coat, dress, glasses, gloves, hat, jacket, jeans, jumper, scarf, skirt, T-shirt, umbrella, watch",
        "grammar": "Simple Present Tense (She wears her blue coat every winter.); Question tags for Simple Present; Adverbs of frequency (always, usually, sometimes, rarely, never); Possessive adjectives",
        "perf": "Performance Assignment: Write and present a digital diary/journal describing daily routines, activities, and their timing.",
    },
    4: {
        "name": "Family Life",
        "sub": "Family members' routines; family members' hobbies and activities",
        "vocab": "couple, role, task, tidying, pet care, brush, take care of, board game, beach, barbecue, bicycle, camera, festival, guitar, hobby, holiday, museum, tent, party, scooter, piano, cooking, camping, cycling, dancing, fishing, swimming",
        "grammar": "Present Progressive Tense (She is brushing her teeth.); Present Progressive vs. Simple Present; Question tags for Present Progressive",
        "perf": "Performance Assignment: Conduct a questionnaire on family members' daily routines and hobbies and present the results.",
    },
    5: {
        "name": "Life in the Neighbourhood and City",
        "sub": "Places for recreation and attractions in the neighbourhood and city; different types of houses",
        "vocab": "square, gym, coast, street fair, sports centre, art gallery, castle, tower, museum, mosque, town, flat/apartment, kitchen, bathroom, bedroom, living room, balcony, terrace, roof, bookcase, sofa, armchair, fridge, oven, dishwasher",
        "grammar": "Comparatives of adjectives (The sofa is more comfortable than the armchair.); Possessive 's; Simple Present Tense; There is / There are",
        "perf": "Performance Assignment: Research house types and draw/present your 'Dream House' to the class.",
    },
    6: {
        "name": "Life in the World",
        "sub": "Basic food types; ordering in a restaurant; food events in the city",
        "vocab": "dairy, nuts, beef, beans, biscuit, jam, oil, lemon, soup, salad, spices, sugar, butter, salt, pasta, flour, bread, tuna, garlic, recipe, boil, cut, slice, cook, chef, dessert, drink, order, starter, main dish, book a table, pay in cash",
        "grammar": "Can for permission (Can I pay in cash?); Have got / Has got; Countable and Uncountable nouns (How many lemons do you need?)",
        "perf": "Performance Assignment: Work in pairs to write and act out a restaurant/café ordering dialogue.",
    },
    7: {
        "name": "Life in Nature",
        "sub": "Types of animals in nature; wild animals in nature; their habitats",
        "vocab": "bird, insect, reptile, mammal, wild, huge, furry, dangerous, tail, tusk, paw, wing, bear, lion, tiger, wolf, giraffe, monkey, elephant, zebra, penguin, parrot, snake, crocodile, gorilla, leopard, whale, eagle, shark, forest, jungle, savanna, ocean",
        "grammar": "Can for capability/ability; Must for external obligation; Wh- questions (where); Comparative and Superlative adjectives",
        "perf": "Performance Assignment: Write a project about wild animals, their living conditions, and wildlife protection.",
    },
    8: {
        "name": "Life in the Universe and Future",
        "sub": "Planet Earth; holidays; school holidays, places, activities, and plans for holidays",
        "vocab": "climate, continent, desert, valley, lake, ocean, season, temperature, river, coral reef, canyon, island, tourism, pack, explore, visit, beach, museum, zoo, amusement park, seaside, destination, sandcastle, seashell",
        "grammar": "Be Going to Future Tense for plans (My family is going to spend the holiday...)",
        "perf": "Performance Assignment: Create a 'Dream Summer Holiday' project with pictures, destinations, and planned activities.",
    },
}

G5_SCHEDULE = [
    (1, "orientation"),
    (2, "revision", "Revision 1", "4. sınıf temel kelime ve dil yapılarının tekrarı"),
    (3, "revision", "Revision 2", "4. sınıf iletişim kalıpları ve temel becerilerin tekrarı"),
    (4, "theme", 1, ["L1", "L2", "L3", "L4", "P1", "R1"]),
    (5, "theme", 1, ["R2", "R3", "R4", "V1", "G1", "W1"]),
    (6, "theme", 1, ["W2", "W3", "W4", "W5", "W6", "S1"]),
    (7, "theme", 1, ["S2", "S3", "S4", "S5", "S6"]),
    (8, "theme", 2, ["L1", "L2", "L3", "L4", "P1", "R1"]),
    (9, "sbp"),
    (10, "theme", 2, ["R2", "R3", "R4", "V1", "G1", "W1"]),
    (11, "theme", 2, ["W2", "W3", "W4", "W5", "W6", "S1"]),
    (12, "theme", 2, ["S2", "S3", "S4", "S5", "S6"]),
    (13, "theme", 3, ["L1", "L2", "L3", "L4", "P1", "R1"]),
    (14, "theme", 3, ["R2", "R3", "R4", "V1", "G1", "W1"]),
    (15, "theme", 3, ["W2", "W3", "W4", "W5", "W6", "S1"]),
    (16, "theme", 3, ["S2", "S3", "S4", "S5", "S6"]),
    (17, "theme", 4, ["L1", "L2", "L3", "L4", "P1", "R1"]),
    (18, "theme", 4, ["R2", "R3", "R4", "V1", "G1", "W1"]),
    (19, "theme", 4, ["W2", "W3", "W4", "W5", "W6", "S1"]),
    (20, "theme", 4, ["S2", "S3", "S4", "S5", "S6"]),
    (21, "theme", 5, ["L1", "L2", "L3", "L4", "P1", "R1"]),
    (22, "theme", 5, ["R2", "R3", "R4", "V1", "G1", "W1"]),
    (23, "theme", 5, ["W2", "W3", "W4", "W5", "W6", "S1"]),
    (24, "theme", 5, ["S2", "S3", "S4", "S5", "S6"]),
    (25, "theme", 6, ["L1", "L2", "L3", "L4", "P1", "R1", "R2", "R3"]),
    (26, "theme", 6, ["R4", "V1", "G1", "W1", "W2", "W3", "W4", "W5"]),
    (27, "sbp"),
    (28, "theme", 6, ["W6", "S1", "S2", "S3", "S4", "S5", "S6"]),
    (29, "theme", 7, ["L1", "L2", "L3", "L4", "P1"]),
    (30, "theme", 7, ["R1", "R2", "R3", "R4", "V1", "G1"]),
    (31, "theme", 7, ["W1", "W2", "W3", "W4", "W5", "W6"]),
    (32, "theme", 7, ["S1", "S2", "S3", "S4", "S5", "S6"]),
    (33, "theme", 8, ["L1", "L2", "L3", "L4", "P1", "R1"]),
    (34, "theme", 8, ["R2", "R3", "R4", "V1", "G1", "W1"]),
    (35, "theme", 8, ["W2", "W3", "W4", "W5", "W6", "S1"]),
    (36, "theme", 8, ["S2", "S3", "S4", "S5", "S6"]),
    (37, "social"),
]

# ============================================================================
# 5. GRADE 6 (MAARİF MODELİ - 3 SAAT) & 6. SINIF SEÇMELİ (2 SAAT)
# ============================================================================
G6_THEMES = {
    1: {
        "name": "School Life",
        "sub": "Roles and responsibilities at school; school routines; national days and celebrations",
        "vocab": "permission, leader, manner, guide, celebration, interview, festival, school ceremony, assembly, speech, support, lead, volunteer, celebrate, instruction, national anthem, parade, flag",
        "grammar": "Present Simple Tense; Adverbs of frequency; Object pronouns; Articles (a/an/the); Imperatives; There is/are; Wh- questions",
        "perf": "Performance Assignment: Prepare and present a poster describing daily routines and roles at school.",
    },
    2: {
        "name": "Classroom Life",
        "sub": "Daily and study routines; learning activities in the classroom; cardinal numbers 100–500; ordinal numbers 1–50",
        "vocab": "habit, research, focus, review, recycle, repeat, revise, work in pairs/groups, diary, method, activity, task, exercise, peer, creative, effective, numbers 100–500, 1st–50th",
        "grammar": "Present Progressive Tense; Present Progressive vs. Simple Present; Question tags; Possessive adjectives; Word order with adverbs; How often?",
        "perf": "Performance Assignment: Design a board/card/quiz game practising cardinal numbers (100–500), ordinal numbers (1–50), and classroom routines.",
    },
    3: {
        "name": "Personal Life",
        "sub": "Body parts, physical appearance and clothes; personality and character",
        "vocab": "image, ankle, skin, swimsuit, tights, trainers, necklace, jewellery, wallet, bracelet, purse, attractive, brilliant, clever, polite, caring, patient, serious, independent, organised, helpful, tidy",
        "grammar": "Have / Has got; Wh- questions (whose); Comparative and Superlative adjectives (regular and irregular)",
        "perf": "Performance Assignment: Create a Personal Profile Poster describing physical appearance, favourite clothes, and personality traits.",
    },
    4: {
        "name": "Family Life",
        "sub": "Family members' jobs, working places, and job routines; different types of family homes and houses",
        "vocab": "author, boss, businessman, cook, dentist, designer, detective, director, employee, employer, journalist, lawyer, manager, painter, pilot, professor, engineer, factory, company, apartment, blanket, carpet, curtain, heating, upstairs, downstairs",
        "grammar": "Present Progressive for future arrangements; Simple Present for timetables; Conjunctions (when, while); Wh- questions (which); Reflexive pronouns",
        "perf": "Performance Assignment: Write a short descriptive booklet about a family member's job, workplace, daily routine, and home.",
    },
    5: {
        "name": "Life in the Neighbourhood and City",
        "sub": "Festivals and events (sports, music, arts) in the neighbourhood and city; transportation in the neighbourhood and city",
        "vocab": "festival, audience, musician, platform, wedding, jazz, pop, rock, rap, celebrate, perform, means of transport, vehicle, railway, underground/subway, van, ship, lorry/truck, motorcycle, overpass, tram, public transport",
        "grammar": "Simple Past Tense (was/were); Wh- questions (why, when); Gerunds and infinitives; Question tags for past (to be); Prepositions of place and time",
        "perf": "Performance Assignment: Create a poster/presentation about a local festival or event and compare transportation options to get there.",
    },
    6: {
        "name": "Life in the World and Culture",
        "sub": "Countries, nationalities, and languages in the world; food types and events from different parts of the world",
        "vocab": "country, nation, capital, flag, tradition, heritage, Türkiye, England, Germany, Austria, Greece, TRNC, Poland, Denmark, Belgium, Netherlands, Sweden, India, Spain, Italy, cuisine, ingredient, appetiser, main course, dessert, dumplings, street food",
        "grammar": "Simple Past Tense (regular verbs); Question tags for Simple Past Tense (regular verbs)",
        "perf": "Performance Assignment: Design a creative country poster featuring nationality, language, traditional food, and a cultural festival.",
    },
    7: {
        "name": "Life in Nature",
        "sub": "Activities in nature; environmental problems in the world and solutions",
        "vocab": "adventure, sailing, snowboarding, hiking, rafting, climbing, camp, plant, danger, effect, energy, pollution, rubbish, destroy, prevent, protect, recycle, reduce, replace, save, solve, reusable",
        "grammar": "Simple Past Tense (irregular verbs); Question tags for Simple Past (irregular); Must and have to for obligation",
        "perf": "Performance Assignment: Write and read aloud a short report on an environmental problem and suggest solutions.",
    },
    8: {
        "name": "Life in the Universe and Future",
        "sub": "Planets and the Earth as a planet; extreme weather; life on Earth in the future",
        "vocab": "Moon, Sun, Mercury, Venus, Mars, Jupiter, Saturn, Uranus, Neptune, atmosphere, orbit, storm, thunder, lightning, flood, drought, tornado, blizzard, hurricane, expert, population, technology, invent, predict",
        "grammar": "Be Going to Future Tense; Simple Future Tense (will for predictions); Question tags for future tenses",
        "perf": "Performance Assignment: Create a 6–8 panel comic strip imagining future life on Earth or other planets.",
    },
}

G6_SCHEDULE = G5_SCHEDULE  # Exact same 2026-2027 Maarif week distribution!

# ============================================================================
# 6. GRADE 7 (NORMAL / 2018 - 4 SAAT) & 7. SINIF SEÇMELİ (2 SAAT)
# ============================================================================
G7_UNITS = {
    1: {
        "name": "Appearance and Personality",
        "sub": "Describing characters/people, making simple comparisons with reasons",
        "vocab": "attractive, beautiful, cute, easy-going, generous, handsome, honest, headscarf, outgoing, plump, punctual, selfish, slim, smart, stubborn",
        "grammar": "What does your best friend look like? What is s/he like? Comparative adjectives: S/he is slimmer/more outgoing than me.",
        "outcomes": [
            "E7.1.L1. Students will be able to understand clear, standard speech on appearances and personalities.",
            "E7.1.SI1. Students will be able to talk about other people's appearances and personalities.",
            "E7.1.SP1. Students will be able to report on appearances and personalities of other people.",
            "E7.1.R1. Students will be able to understand a simple text about appearances, personalities, and comparisons.",
            "E7.1.W1. Students will be able to write simple pieces to compare people.",
        ],
        "activities": "Visual dictionary, famous person appearance & personality poster, role-play.",
    },
    2: {
        "name": "Sports",
        "sub": "Talking about routines and daily activities, frequency adverbs",
        "vocab": "achieve, beat, draw, equipment, go jogging/swimming/skating, go on a diet, hit, indoor/outdoor, injury, lose, medal, score a goal, spectator, success, train",
        "grammar": "Simple Present Tense & Frequency adverbs (always, usually, often, sometimes, never; once a month, twice a day); How often do you train?",
        "outcomes": [
            "E7.2.L1. Students will be able to recognize frequency adverbs in simple oral texts.",
            "E7.2.SI1. Students will be able to ask questions related to the frequency of events.",
            "E7.2.SP1. Students will be able to talk about routines/daily activities by using frequency adverbs and giving reasons.",
            "E7.2.R1. Students will be able to understand short and simple texts on sports.",
            "E7.2.W1. Students will be able to write pieces about routines/daily activities by using frequency adverbs.",
        ],
        "activities": "Famous athlete's daily routine writing task, 'Find Someone Who', sports interviews.",
    },
    3: {
        "name": "Biographies",
        "sub": "Talking about past events, telling dates and life milestones",
        "vocab": "alone, award, brilliant, die, get engaged/married, graduate, grow up, move, own, prize, raise children",
        "grammar": "Simple Past Tense (was/were & regular/irregular verbs): S/he was born in 1970. Why did s/he move to Manchester?",
        "outcomes": [
            "E7.3.L1. Students will be able to recognize specific information in oral texts dealing with past events and dates.",
            "E7.3.SI1. Students will be able to talk about past events with definite time.",
            "E7.3.SP1. Students will be able to describe past events and experiences.",
            "E7.3.R1. Students will be able to spot specific information about names and dates in past events.",
            "E7.3.W1. Students will be able to write a short and simple report about past events.",
        ],
        "activities": "Short biography research & writing project about a scientist or historical figure.",
    },
    4: {
        "name": "Wild Animals",
        "sub": "Describing wild animals, habitats, past events, and making suggestions to protect wildlife",
        "vocab": "attack, be afraid of, eagle, falcon, hawk, owl, cage, desert, enormous, extinct, habitat, harm, hunt, jungle, dolphin, elephant, giraffe, lion, shark, tiger, poisonous, prey, alligator, crocodile, snake, survive",
        "grammar": "Simple Present & Simple Past; Should / shouldn't: We should protect wild animals. We shouldn't hunt them.",
        "outcomes": [
            "E7.4.L1. Students will be able to understand past and present events in oral texts.",
            "E7.4.L2. Students will be able to identify the names of wild animals in simple oral texts.",
            "E7.4.SI1. Students will be able to ask people questions about characteristics of wild animals.",
            "E7.4.SP1. Students will be able to make simple suggestions.",
            "E7.4.SP2. Students will be able to report on past and present events.",
            "E7.4.R1. Students will be able to understand past and present events in simple texts including explanations.",
            "E7.4.R2. Students will be able to spot the names of wild animals in simple texts.",
            "E7.4.W1. Students will be able to write pieces describing wildlife.",
        ],
        "activities": "Wild animals protection poster, visual dictionary.",
    },
    5: {
        "name": "Television",
        "sub": "Expressing TV preferences, personal opinions, and past viewing experiences",
        "vocab": "appear, channel, commercial, director, discussion, documentary, news, quiz show, reality show, recommend, remote control, series, sitcom, soap opera, talk show",
        "grammar": "Prefer + noun/V-ing + to: I prefer movies to TV series.; Simple Past: Did you watch the documentary last night?",
        "outcomes": [
            "E7.5.L1. Students will be able to understand simple oral texts about daily routines and preferences.",
            "E7.5.SI1. Students will be able to ask questions about preferences of other people.",
            "E7.5.SI2. Students will be able to talk about past events and personal experiences.",
            "E7.5.SP1. Students will be able to state their preferences.",
            "E7.5.SP2. Students will be able to describe past events in a simple way.",
            "E7.5.R1. Students will be able to understand simple texts about daily routines and preferences.",
            "E7.5.R2. Students will be able to understand simple texts about past events.",
            "E7.5.W1. Students will be able to write pieces about daily routines and preferences.",
        ],
        "activities": "TV programme poster presentation, pair preference interviews.",
    },
    6: {
        "name": "Celebrations",
        "sub": "Making suggestions, accepting/refusing, sequencing arrangements, expressing needs and quantity",
        "vocab": "arrange, attend, beverage, decorate, fancy, guest, host, invitation card, invite, organize, refuse, wrap",
        "grammar": "Would you like some cake? First / Then / Finally; Quantifiers: some, a lot of, many, a few, a little",
        "outcomes": [
            "E7.6.L1. Students will be able to recognize utterances related to suggestions, needs and quantity.",
            "E7.6.SI1. Students will be able to talk about arrangements and sequences of actions.",
            "E7.6.SP1. Students will be able to make suggestions.",
            "E7.6.SP2. Students will be able to express needs and quantity.",
            "E7.6.R1. Students will be able to understand texts about celebrations.",
            "E7.6.W1. Students will be able to write invitation cards.",
        ],
        "activities": "Designing invitation cards, party planning sequencing task.",
    },
    7: {
        "name": "Dreams",
        "sub": "Making predictions about the future",
        "vocab": "believe, career, dream, excellent, guess, imagine, peaceful, predict, probably, receive, trick",
        "grammar": "Simple Future Tense (will / won't) & may: I will definitely go to university. I hope so / I hope not.",
        "outcomes": [
            "E7.7.L1. Students will be able to understand utterances about predictions and future events.",
            "E7.7.SI1. Students will be able to talk about simple predictions.",
            "E7.7.SP1. Students will be able to report on simple predictions.",
            "E7.7.R1. Students will be able to understand short and simple texts about predictions.",
            "E7.7.W1. Students will be able to write pieces about predictions and future events.",
        ],
        "activities": "Letter about future dreams and expectations, visual dictionary.",
    },
    8: {
        "name": "Public Buildings",
        "sub": "Public buildings and giving explanations/reasons (infinitive of purpose)",
        "vocab": "amusement park, art gallery, bakery, chemist's, city hall, coffee shop, department store, fire station, game/music store, governorship, grocery, movie theater, municipality, police station, shopping mall",
        "grammar": "To + V1 (purpose): I went to the cinema to watch a documentary. You should go to the bakery to buy bread.",
        "outcomes": [
            "E7.8.L1. Students will be able to recognize the names of public buildings.",
            "E7.8.L2. Students will be able to understand explanations with reasons.",
            "E7.8.SI1. Students will be able to give explanations with reasons.",
            "E7.8.SP1. Students will be able to report on explanations with reasons.",
            "E7.8.R1. Students will be able to understand simple expressions about explanations with reasons.",
            "E7.8.W1. Students will be able to write pieces about explanations with reasons.",
        ],
        "activities": "Neighbourhood public buildings map & purpose sentences.",
    },
    9: {
        "name": "Environment",
        "sub": "Describing simple processes, expressing obligation, giving explanations/reasons",
        "vocab": "balance, climate, eco-friendly, efficient, global warming, greenhouse effect, increase, nature, protect, pollute/pollution, recycle, renewable, responsible, solar/wind energy, take action",
        "grammar": "Must / mustn't / have to / should: We must stop destroying forests. We have to use public transportation.; First, then, finally",
        "outcomes": [
            "E7.9.L1. Students will be able to understand phrases and high-frequency vocabulary about environment.",
            "E7.9.L2. Students will be able to follow how a simple process is described in clear oral texts.",
            "E7.9.SI1. Students will be able to talk about obligations.",
            "E7.9.SI2. Students will be able to give simple instructions for a specific process.",
            "E7.9.SP1. Students will be able to give a simple description or presentation of a process.",
            "E7.9.R1. Students will be able to identify specific information in texts about environment.",
            "E7.9.W1. Students will be able to write short, simple messages about environment.",
            "E7.9.W2. Students will be able to write a short description of a process.",
        ],
        "activities": "Environmental protection poster, recycling process steps.",
    },
    10: {
        "name": "Planets",
        "sub": "Making comparisons, talking about past space discoveries and general truths",
        "vocab": "atmosphere, evidence, explore, galaxy, gravity, meteor, moon, observe, orbit, planet, proof, rescue, satellite, solar system, space shuttle, surface, universe",
        "grammar": "Comparatives & Superlatives: Jupiter is larger than Saturn.; Simple Past: When did scientists discover Pluto?",
        "outcomes": [
            "E7.10.L1. Students will be able to identify the discussion topic about popular science in simple oral texts.",
            "E7.10.SI1. Students will be able to make simple comparisons.",
            "E7.10.SI2. Students will be able to talk about past events.",
            "E7.10.SP1. Students will be able to report on general truths in various ways.",
            "E7.10.R1. Students will be able to identify specific information in texts about facts and general truths.",
            "E7.10.R2. Students will be able to identify specific information about past events.",
            "E7.10.W1. Students will be able to write short and basic descriptions of facts and general truths.",
        ],
        "activities": "Solar system poster & planet facts, complete visual dictionary.",
    },
}

G7_ASSIGN = [
    (1, 1), (2, 1), (3, 1),
    (4, 2), (5, 2), (6, 2), (7, 2),
    (8, 3), (9, 3), (10, 3), (11, 3),
    (12, 4), (13, 4), (14, 4),
    (15, 5), (16, 5), (17, 5), (18, "social"),
    (19, 6), (20, 6), (21, 6),
    (22, 7), (23, 7), (24, 7),
    (25, 8), (26, 8), (27, 8),
    (28, 9), (29, 9), (30, 9), (31, 9),
    (32, "holiday_eid"),
    (33, 10), (34, 10), (35, 10), (36, 10), (37, "social"),
]

# ============================================================================
# 7. GRADE 8 (NORMAL / 2018 - 4 SAAT) & 8. SINIF SEÇMELİ (2 SAAT)
# ============================================================================
G8_UNITS = {
    1: {
        "name": "Friendship",
        "sub": "Accepting and refusing invitations, apologizing, giving explanations and reasons",
        "vocab": "back up, best/close/true friend, buddy, cool, count on, get on well with, laid-back, mate, secret, share, support, trust",
        "grammar": "Would you like to...? How about + V-ing? Shall we...? Accepting/refusing with reasons (because); Be going to / will for invitations",
        "outcomes": [
            "E8.1.L1. Students will be able to understand specific information in short conversations on accepting/refusing, apologizing and making inquiries.",
            "E8.1.SI1. Students will be able to interact in short conversations involving accepting/refusing offers, apologizing and making inquiries.",
            "E8.1.SP1. Students will be able to structure a talk to make simple inquiries, give explanations and reasons.",
            "E8.1.R1. Students will be able to understand short and simple texts about friendship.",
            "E8.1.R2. Students will be able to understand short and simple invitation letters, cards and e-mails.",
            "E8.1.W1. Students will be able to write a short letter apologizing and giving reasons for not attending a party.",
        ],
        "activities": "Visual dictionary, invitation & apology letter writing, friendship role-play.",
    },
    2: {
        "name": "Teen Life",
        "sub": "Expressing likes, dislikes, preferences, personal opinions, and daily routines of teenagers",
        "vocab": "argue, casual fashion, impressive, relationship, ridiculous, serious, snob, teenager, terrific, trendy, unbearable, types of music",
        "grammar": "Simple Present Tense; Prefer + V-ing + to + V-ing; love/like/enjoy/hate/can't stand/be fond of/be keen on",
        "outcomes": [
            "E8.2.L1. Students will be able to understand phrases and expressions about regular activities of teenagers.",
            "E8.2.SI1. Students will be able to talk about regular activities of teenagers.",
            "E8.2.SP1. Students will be able to express what they prefer, like and dislike.",
            "E8.2.SP2. Students will be able to give a simple description of daily activities.",
            "E8.2.R1. Students will be able to understand short and simple texts about regular activities of teenagers.",
            "E8.2.W1. Students will be able to write a short and simple paragraph about regular activities of teenagers.",
        ],
        "activities": "Music band paragraph writing, 'Find Someone Who', teen routines survey.",
    },
    3: {
        "name": "In the Kitchen",
        "sub": "Describing simple cooking processes, expressing preferences, making simple inquiries",
        "vocab": "bake, bitter, boil, chop, flour, fry, ingredients, kitchen tools, meal, mix, oil, peel, pour, salty, slice, sour, spicy, tasty",
        "grammar": "Sequencing linkers (First, Second, Then, Next, After that, Finally); Imperatives for recipes; Prefer",
        "outcomes": [
            "E8.3.L1. Students will be able to get the gist of short, clear, simple descriptions of a process.",
            "E8.3.SI1. Students will be able to ask and answer questions about how something is processed.",
            "E8.3.SP1. Students will be able to give a simple description about a process.",
            "E8.3.R1. Students will be able to understand the overall meaning of short texts about a process.",
            "E8.3.R2. Students will be able to guess the meaning of unknown words from the text.",
            "E8.3.W1. Students will be able to write a series of simple sentences using linkers to describe a process.",
        ],
        "activities": "Favourite meal recipe poster with preparation steps, visual dictionary.",
    },
    4: {
        "name": "On the Phone",
        "sub": "Following phone conversations, stating decisions taken at the time of speaking",
        "vocab": "available, connect, contact, dial, engaged, extension, get/keep in touch, get back, hang on/up, hold, line, memo, pick up, polite, put someone through",
        "grammar": "Phone expressions (May I speak to...? Hold on a minute.); Will for spontaneous decisions (I'll get back to you / I'll take that.)",
        "outcomes": [
            "E8.4.L1. Students will be able to understand phrases and related vocabulary items.",
            "E8.4.L2. Students will be able to follow a phone conversation.",
            "E8.4.SI1. Students will be able to make a simple phone call asking and responding to questions.",
            "E8.4.SP1. Students will be able to express decisions taken at the moment of conversation.",
            "E8.4.R1. Students will be able to understand short and simple texts with related vocabulary.",
            "E8.4.W1. Students will be able to write short and simple conversations.",
        ],
        "activities": "Call-center drama role-play with problem/solution cards.",
    },
    5: {
        "name": "The Internet",
        "sub": "Accepting/refusing, making excuses, asking for clarification, describing internet habits",
        "vocab": "account, attachment, browse, browser, comment, confirm, connection, delete, download/upload, log on/in/off, register, reply, screen, search engine, sign in/up, social networking site, website",
        "grammar": "What do you mean? Do you mean...?; Why don't we...? I'm sorry, I can't because...",
        "outcomes": [
            "E8.5.L1. Students will be able to understand the gist of oral texts.",
            "E8.5.L2. Students will be able to comprehend phrases and related vocabulary items.",
            "E8.5.SI1. Students will be able to talk about their Internet habits.",
            "E8.5.SI2. Students will be able to exchange information about the Internet.",
            "E8.5.SP1. Students will be able to make excuses, and accept and refuse offers.",
            "E8.5.R1. Students will be able to identify main ideas in short texts about internet habits.",
            "E8.5.R2. Students will be able to find specific information about the Internet in various texts.",
            "E8.5.W1. Students will be able to write a basic paragraph to describe their internet habits.",
        ],
        "activities": "Internet habits poster, visual dictionary, safety tips discussion.",
    },
    6: {
        "name": "Adventures",
        "sub": "Expressing preferences with reasons, making comparisons about extreme sports",
        "vocab": "amusing, bungee-jumping, canoeing, caving, challenging, disappointing, entertaining, exciting, extreme sports, fascinating, hang-gliding, kayaking, motor-racing, paragliding, rafting, skateboarding, take risks",
        "grammar": "Would rather + V1 + than + V1; Prefer + V-ing + to + V-ing; Comparatives (more/less dangerous than)",
        "outcomes": [
            "E8.6.L1. Students will be able to follow a discussion on adventures.",
            "E8.6.L2. Students will be able to understand the main points of simple messages.",
            "E8.6.SI1. Students will be able to interact with reasonable ease in short conversations.",
            "E8.6.SI2. Students will be able to talk about comparisons, preferences and their reasons.",
            "E8.6.SP1. Students will be able to make comparisons about sports and games.",
            "E8.6.R1. Students will be able to understand short texts to find main points about adventures.",
            "E8.6.W1. Students will be able to write a short paragraph comparing two objects/sports.",
        ],
        "activities": "Poster illustrating three extreme sports destinations in Türkiye.",
    },
    7: {
        "name": "Tourism",
        "sub": "Describing places, expressing preferences, making comparisons, talking about experiences",
        "vocab": "all-inclusive, ancient, architecture, attraction, bed and breakfast, countryside, cultural destination, fascinating, historic site, incredible, resort, rural, urban",
        "grammar": "Present Perfect Tense (Have you ever been to...? I have been to / never been to...); Prefer / would rather; Comparatives",
        "outcomes": [
            "E8.7.L1. Students will be able to understand and extract specific information from short oral texts.",
            "E8.7.SI1. Students will be able to exchange information about tourism.",
            "E8.7.SI2. Students will be able to talk about favorite tourist attractions by giving details.",
            "E8.7.SP1. Students will be able to express preferences for tourist attractions and give reasons.",
            "E8.7.SP2. Students will be able to make simple comparisons between tourist attractions.",
            "E8.7.SP3. Students will be able to express their experiences about places.",
            "E8.7.R1. Students will be able to find specific information from various texts about tourism.",
            "E8.7.W1. Students will be able to design a brochure, advertisement or postcard about tourist attractions.",
        ],
        "activities": "Peer holiday interview, travel brochure/postcard design.",
    },
    8: {
        "name": "Chores",
        "sub": "Expressing likes/dislikes, obligations, and household/school responsibilities",
        "vocab": "arrive on time, clean up, do the laundry, iron, keep quiet, keep/break promises, load/empty the dishwasher, make the bed, obey the rules, return books, set the table, take out the garbage, tidy up, to-do list, wash/dry the dishes",
        "grammar": "Must / have to / has to (obligation); Be responsible for / be in charge of + V-ing; It is necessary to...",
        "outcomes": [
            "E8.8.L1. Students will be able to identify main points of a short talk describing responsibilities.",
            "E8.8.L2. Students will be able to understand obligations, likes and dislikes in oral texts.",
            "E8.8.L3. Students will be able to follow topic change during factual, short talks.",
            "E8.8.SI1. Students will be able to interact during simple, routine tasks.",
            "E8.8.SI2. Students will be able to talk about responsibilities.",
            "E8.8.SP1. Students will be able to express obligations, likes and dislikes in simple terms.",
            "E8.8.R1. Students will be able to understand short and simple texts about responsibilities.",
            "E8.8.W1. Students will be able to write short poems/stories about feelings and responsibilities.",
        ],
        "activities": "Family responsibilities paragraph, classroom rules & chores list.",
    },
    9: {
        "name": "Science",
        "sub": "Describing actions happening currently and talking about past scientific achievements",
        "vocab": "cell, cure, discover, do an experiment, explode, explore, find out, genius, high-tech, invent, lab, process, result, safety, scientific, search, succeed, test tube, vaccination",
        "grammar": "Present Continuous Tense (nowadays, currently); Simple Past Tense (Archimedes invented..., Newton discovered...)",
        "outcomes": [
            "E8.9.L1. Students will be able to recognize main ideas and key information in oral texts about science.",
            "E8.9.SI1. Students will be able to talk about actions happening currently and in the past.",
            "E8.9.SI2. Students will be able to involve in simple discussions about scientific achievements.",
            "E8.9.SP1. Students will be able to describe actions happening currently.",
            "E8.9.SP2. Students will be able to present information about scientific achievements.",
            "E8.9.R1. Students will be able to understand short texts about actions happening currently and in the past.",
            "E8.9.R2. Students will be able to identify main ideas and supporting details in texts about science.",
            "E8.9.W1. Students will be able to write simple descriptions of scientific achievements.",
        ],
        "activities": "Scientific inventions/discoveries poster, visual dictionary.",
    },
    10: {
        "name": "Natural Forces",
        "sub": "Making predictions about the future of the Earth, giving reasons and results",
        "vocab": "avalanche, disaster, drought, earthquake, erosion, flood, global warming, hurricane, landslide, melt, suffer, survivor, tornado, tsunami, volcano",
        "grammar": "Simple Future Tense (will / won't): I think there will be water shortage because... So we should/must...",
        "outcomes": [
            "E8.10.L1. Students will be able to identify main points of TV news about natural forces and disasters.",
            "E8.10.SI1. Students will be able to talk about predictions concerning the future of the Earth.",
            "E8.10.SI2. Students will be able to negotiate reasons and results to support predictions.",
            "E8.10.SP1. Students will be able to express predictions concerning the future of the Earth.",
            "E8.10.SP2. Students will be able to give reasons and results for predictions about natural disasters.",
            "E8.10.R1. Students will be able to identify specific information in simple texts about natural forces.",
            "E8.10.W1. Students will be able to write a short paragraph about reasons and results of natural disasters.",
        ],
        "activities": "Eco-precautions campaign, complete and reflect on visual dictionary.",
    },
}

G8_ASSIGN = [
    (1, 1), (2, 1), (3, 1),
    (4, 2), (5, 2), (6, 2),
    (7, 3), (8, 3), (9, 3), (10, 3),
    (11, 4), (12, 4), (13, 4),
    (14, 5), (15, 5), (16, 5), (17, 5), (18, "social"),
    (19, 6), (20, 6), (21, 6),
    (22, 7), (23, 7), (24, 7), (25, 7),
    (26, 8), (27, 8), (28, 8),
    (29, 9), (30, 9), (31, 9),
    (32, "holiday_eid"),
    (33, 9), (34, 10), (35, 10), (36, 10), (37, "social"),
]

# ============================================================================
# 8. GRADE 9 (MAARİF MODELİ - 4 SAAT)
# ============================================================================
G9_THEMES = {
    1: {
        "name": "School Life",
        "sub": "Students of different countries, nationalities, and languages; capitals and tourist attractions; national days and celebrations",
        "vocab": "Türkiye, UK, USA, South Korea, Poland, Chile, Peru, Thailand, Norway, Hungary, Azerbaijan, Uzbekistan, TRNC, Kazakhstan, sightseeing, tourist attraction, ancient ruin, palace, square, tower, castle, monument, UNESCO World Heritage Site, fluently",
        "grammar": "To be (present): Where are you from? What is your nationality?; Modal 'Can' (language ability & tourist possibilities)",
        "perf": "Performance Assignment: Introduce a country, its capital, languages, and famous tourist attractions with visuals.",
    },
    2: {
        "name": "Classroom Life",
        "sub": "Classmates, friendships, daily and study routines, habits, and activities",
        "vocab": "wake up, get dressed, charge phone, attend classes, take notes, focus, highlight, keep up with, run errands, always, often, sometimes, occasionally, rarely, never, slowly, quickly, carefully, neatly",
        "grammar": "Simple Present Tense (daily and study routines, habits, adverbs of frequency & manner)",
        "perf": "Performance Assignment: Prepare a study routine & habits guide and share it in pairs.",
    },
    3: {
        "name": "Personal Life: Physical Appearance & Personality",
        "sub": "Physical appearance in terms of physical features and personality in terms of personal traits and characters",
        "vocab": "plump, slim, well-built, medium-height, wavy, curly, straight, brunette, fair, middle-aged, attractive, smart, confident, cheerful, outgoing, calm, shy, honest, brave, gentle, generous, peaceful, moody",
        "grammar": "Simple Present Tense (to be, look like, sound, seem); Too & enough (S/he is too young / good enough.)",
        "perf": "Performance Assignment: Write and present a character profile describing physical appearance and personality traits.",
    },
    4: {
        "name": "Family Life",
        "sub": "Family members' jobs, work routines, work activities and workplaces",
        "vocab": "bank clerk, security guard, pharmacist, photographer, journalist, architect, lawyer, accountant, computer programmer, scientist, psychologist, content creator, digital marketer, counsellor, lab, clinic, remotely, advise, manage, develop",
        "grammar": "Simple Present Tense (affirmative, negative, interrogative for jobs & work routines); Prepositions of place (at, in, on)",
        "perf": "Performance Assignment: Interview a family member about their career/workplace and present their work routine.",
    },
    5: {
        "name": "Life in the House & Neighbourhood",
        "sub": "Types of houses, rooms, furniture and activities in the house",
        "vocab": "detached house, semi-detached house, terraced house, block of flats, villa, cottage, bungalow, penthouse, utility room, corridor, terrace, sofa, wardrobe, bedside table, bathtub, basin, hoover, cushion, curtains, spacious, stylish",
        "grammar": "Simple Present Tense vs. Present Progressive Tense (now, at the moment, at present); Possessive adjectives",
        "perf": "Performance Assignment: Describe a home type, its rooms, furniture, and current household activities.",
    },
    6: {
        "name": "Life in the City & Country",
        "sub": "Local and international food culture and food festivals in the city",
        "vocab": "cuisine, traditional, street food, food fair, feast, ingredients, sweetcorn, seafood, aubergine, courgette, lahmacun, couscous, kebab, stew, noodles, curry, tacos, falafel, spicy, savoury, juicy, creamy, stall, vendor, stir",
        "grammar": "Simple Present with 'or' & Wh-questions; Present Progressive Tense; Simple Present vs. Present Progressive",
        "perf": "Performance Assignment: Prepare a presentation on a local or international food festival and its signature dishes.",
    },
    7: {
        "name": "Life in the World & Nature",
        "sub": "Nature, endangered animals, their natural living conditions and habitats, and protection of them",
        "vocab": "polar bear, sea turtle, Asian elephant, tiger, whale, great white shark, penguin, panda, dolphin, chimpanzee, cheetah, grasslands, rainforests, woodlands, oceans, deserts, survive, breed, donate, protect, threaten, overhunting, habitat loss, renewable",
        "grammar": "Simple Present Tense; Simple Past Tense with 'to be' (was/were, there was/there were); Modal 'should' for advice/protection",
        "perf": "Performance Assignment: Research an endangered species, compare past vs. current population, and propose protection steps.",
    },
    8: {
        "name": "Life in the Universe & Future",
        "sub": "Films, film genres, futuristic films with futuristic ideas, and technology",
        "vocab": "comedy, action, cartoon, romantic, adventure, sci-fi, detective, thriller, mystery, horror, documentary, biographical, space adventure, robots, time travel, virtual reality, futuristic, artificial, legendary, epic",
        "grammar": "Simple Future Tense (will / won't for predictions and expectations); Simple Present Tense (film descriptions)",
        "perf": "Performance Assignment: Review a futuristic film and present predictions about future technology.",
    },
}

G9_SCHEDULE = [
    (1, "orientation"),
    (2, "revision", "Revision 1", "8. sınıf 1–4. tema kelime ve dil bilgisi yapılarının tekrarı (Simple Present/Progressive, must, can, have to, Simple Past, used to)"),
    (3, "revision", "Revision 1 (Devam)", "8. sınıf 1–4. tema okuma, yazma ve konuşma becerilerinin tekrarı"),
    (4, "revision", "Revision 2", "8. sınıf 5–8. tema kelime ve dil bilgisi yapılarının tekrarı (Present Perfect, Conditional 1, wish clauses, Future tenses)"),
    (5, "revision", "Revision 2 (Devam)", "8. sınıf 5–8. tema bütüncül beceri tekrarı"),
    (6, "theme", 1, ["L1", "L2", "L3", "L4", "P1", "R1"]),
    (7, "theme", 1, ["R2", "R3", "R4", "V1", "G1", "W1"]),
    (8, "theme", 1, ["W2", "W3", "W4", "W5", "W6", "W7"]),
    (9, "theme", 1, ["S1", "S2", "S3", "S4", "S5", "S6"], "Not: 9. haftanın 2 saati Theme 1 konuşma, 2 saati Theme 2 (Classroom Life) girişi olarak işlenir."),
    (10, "theme", 2, ["R2", "R3", "R4", "V1", "G1", "W1"]),
    (11, "theme", 2, ["W2", "W3", "W4", "W5", "W6", "W7"]),
    (12, "theme", 2, ["S1", "S2", "S3", "S4", "S5", "S6"]),
    (13, "theme", 3, ["L1", "L2", "L3", "L4", "P1", "R1", "R2"]),
    (14, "theme", 3, ["R3", "R4", "V1", "G1", "W1"], "Not: 2 saat Yazılı/Değerlendirme (Evaluation) + 2 saat Theme 3."),
    (15, "theme", 3, ["W2", "W3", "W4", "W5", "W6", "W7"]),
    (16, "theme", 3, ["S1", "S2", "S3", "S4", "S5", "S6"]),
    (17, "theme", 4, ["L1", "L2", "L3", "L4", "P1", "R1"]),
    (18, "sbp"),
    (19, "theme", 4, ["R2", "R3", "R4", "V1", "G1", "W1"]),
    (20, "theme", 4, ["W2", "W3", "W4", "W5", "W6", "W7"]),
    (21, "theme", 4, ["S1", "S2", "S3", "S4", "S5", "S6"], "Not: 2 saat Theme 4 konuşma + 2 saat Theme 5 (Life in the House & Neighbourhood) girişi."),
    (22, "theme", 5, ["R2", "R3", "R4", "V1", "G1", "W1"]),
    (23, "theme", 5, ["W2", "W3", "W4", "W5", "W6", "W7"]),
    (24, "theme", 5, ["S1", "S2", "S3", "S4", "S5", "S6"]),
    (25, "theme", 6, ["L1", "L2", "L3", "L4", "P1", "R1"]),
    (26, "theme", 6, ["R2", "R3", "R4", "V1", "G1", "W1"]),
    (27, "theme", 6, ["W2", "W3", "W4", "W5", "W6", "W7"]),
    (28, "theme", 6, ["S1", "S2", "S3", "S4", "S5", "S6"], "Not: 2 saat Theme 6 konuşma + 2 saat Theme 7 (Life in the World & Nature) girişi."),
    (29, "theme", 7, ["R2", "R3", "R4", "V1", "G1", "W1"]),
    (30, "theme", 7, ["W2", "W3", "W4", "W5", "W6", "W7"]),
    (31, "theme", 7, ["S1", "S2", "S3", "S4", "S5", "S6"]),
    (32, "theme", 8, ["L1", "L2", "L3", "L4", "P1", "R1"]),
    (33, "theme", 8, ["R2", "R3", "R4", "V1", "G1", "W1"], "Not: 2 saat Theme 8 + 2 saat Değerlendirme (Evaluation)."),
    (34, "theme", 8, ["W2", "W3", "W4", "W5", "W6", "W7"]),
    (35, "theme", 8, ["S1", "S2", "S3", "S4", "S5", "S6"]),
    (36, "sbp"),
    (37, "social"),
]

# ============================================================================
# 9. GRADE 10 (MAARİF MODELİ - 4 SAAT)
# ============================================================================
G10_THEMES = {
    1: {
        "name": "School Life & Education",
        "sub": "Different types of schools in the world; regular and extracurricular activities; school anxiety and stress; national days and celebrations",
        "vocab": "educational system, diploma, extracurricular activity, qualification, nursery, preschool, primary/secondary/boarding school, staffroom, locker room, chess/coding/volunteering club, anxiety, time management, perfectionist",
        "grammar": "Simple Present vs. Present Progressive; Indefinite pronouns (something, anything, nothing); Question tags; Adverbs of frequency; Must/can't for deduction; Object pronouns",
        "perf": "Performance Assignment: Compare two school systems around the world and suggest strategies to manage school stress.",
    },
    2: {
        "name": "Classroom Life & Learning",
        "sub": "Learning activities in the classroom; personal learning styles; learning with technology in the classroom",
        "vocab": "role-play, interactive activity, brainstorming, summarise, analyse, define, conclude, note-taking, mind mapping, self-assessment, visualise, artificial intelligence (AI), upload, access, switch on/off",
        "grammar": "Simple Future vs. Be Going to; Question tags; Should & ought to; Must & have to; Reflexive pronouns; Can & Might; Possessive pronouns & 's",
        "perf": "Performance Assignment: Design a personal learning strategy plan integrating digital tools and AI responsibly.",
    },
    3: {
        "name": "Personal Life and Well-Being",
        "sub": "Body parts, human illnesses and diseases; human nature and well-being today and in the future; fashion and personal fashion preferences",
        "vocab": "forehead, eyebrow, fever, cough, headache, allergy, painkiller, emergency, dizzy, breathe, empathy, global citizenship, digital detox, sustainability, self-care, ambitious, compassionate, stylish, smart casual, vintage, floral, striped",
        "grammar": "Simple Present vs. Present Progressive for future; Mixed future tenses; Should for advice; Can/Could for ability; -ing / -ed adjectives; Comparatives; as...as, same...as",
        "perf": "Performance Assignment: Prepare a well-being & digital detox guide or personal style presentation.",
    },
    4: {
        "name": "Family Life & Home",
        "sub": "Family members and their daily routines today and in the past; hobbies and interests; different types of houses and families from the world",
        "vocab": "sibling, distant relative, single-parent/nuclear family, run errands, commute, do the dusting/laundry/ironing, detached/semi-detached/attached house, igloo, hut, houseboat, farmhouse, treehouse, trekking, archery, sitcom",
        "grammar": "Simple Past Tense (was/were, there was/were, regular & irregular verbs); Question tags; Could for past ability; Used to",
        "perf": "Performance Assignment: Compare family routines and house types in the past vs. today.",
    },
    5: {
        "name": "Life in the Neighbourhood, City & Social Life",
        "sub": "Activities to do in attractions (cafes, cinemas, gyms); getting help from services (pharmacies, hospitals); pros and cons of transportation",
        "vocab": "chill out, attend fitness classes, join tournaments, first-aid kit, bandage, medicine, check blood pressure, public transport, underground, ferry, tram, e-scooters, eco-friendly, reliable, efficient, affordable, convenient, polluting",
        "grammar": "Past Progressive Tense; Simple Past vs. Past Progressive (when/while); Question tags for past tenses",
        "perf": "Performance Assignment: Evaluate pros and cons of urban transportation options in your city.",
    },
    6: {
        "name": "Life in the World & Culture",
        "sub": "Continents, countries, and nationalities; shopping for food and personal food preferences; food culture from different parts of the world",
        "vocab": "Belgium, Croatia, TRNC, Czechia, Denmark, Finland, Netherlands, Portugal, Sweden, Switzerland, Egypt, Brazil, Argentina, continents, vegetarian, vegan, cashier, trolley, receipt, discount, gluten-free, halal, kebab, baklava, sushi, croissant",
        "grammar": "Present Perfect Tense (how long, since, for, already, just); Question tags; Be able to; Countable/Uncountable (some, any, much, many); Need / needn't",
        "perf": "Performance Assignment: Present a world food culture guide highlighting dietary preferences and traditions.",
    },
    7: {
        "name": "Life in Nature & Global Problems",
        "sub": "Natural resources; global problems related to natural resources; protecting natural resources",
        "vocab": "renewable/non-renewable resources, solar/wind/geothermal energy, freshwater, deforestation, soil pollution, habitat destruction, global warming, climate change, biodiversity, water shortage, carbon footprint, greenhouse gases, reuse, take precautions",
        "grammar": "Defining Relative Clauses (who, which, that); Connecting words (so...) for cause and effect",
        "perf": "Performance Assignment: Create an awareness campaign on protecting natural resources and reducing carbon footprint.",
    },
    8: {
        "name": "Life in the Universe & The Future",
        "sub": "Planets and space; life in the universe; space explorations",
        "vocab": "Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune, Milky Way, satellite, meteor, asteroid, comet, orbit, revolve, atmosphere, space colony, telescope, astronaut, spacecraft, rocket, launch, conduct experiments, spacewalk",
        "grammar": "Zero Conditional (scientific facts); First Conditional (possible future situations)",
        "perf": "Performance Assignment: Research a space exploration mission and present future space scenarios.",
    },
}

G10_SCHEDULE = G9_SCHEDULE  # Exact same 2026-2027 Maarif high school schedule!

# ============================================================================
# 10. GRADE 11 (NORMAL / 2018 - 4 SAAT)
# ============================================================================
G11_UNITS = {
    1: {
        "name": "Future Jobs",
        "sub": "Making plans and predictions, making an appointment, talking on the phone",
        "vocab": "bio-genetic engineering, mechatronics, entrepreneur, CV, letter of intent, appointment, job ad, interview, deadline",
        "grammar": "Be going to & Will (future plans and predictions); Phone appointment expressions",
        "outcomes": [
            "E11.1.L1. Students will be able to detect factual information about job related topics in a recorded text.",
            "E11.1.P1. Students will be able to practice contraction of 'will' and 'am/is/are going to'.",
            "E11.1.S1. Students will be able to talk about future plans and predictions.",
            "E11.1.S2. Students will be able to make an appointment on the phone.",
            "E11.1.R1. Students will be able to analyze job ads to match them with CVs.",
            "E11.1.R2. Students will be able to find the main idea of a text on successful entrepreneurs.",
            "E11.1.W1. Students will be able to write CVs/Letters of intent for different job applications.",
        ],
        "activities": "Job interview videos, CV & cover letter writing, phone appointment role-play.",
    },
    2: {
        "name": "Hobbies and Skills",
        "sub": "Expressing likes, dislikes, interests, preferences, present and past abilities",
        "vocab": "gifted in, specialize in, keen on, calligraphy, fixing gadgets, hang out, prefer, would rather",
        "grammar": "Gerunds after prepositions (good at, keen on); Can / could (present & past abilities); Would rather... than...",
        "outcomes": [
            "E11.2.L1. Students will be able to build relationships between conversations and pictures about likes, dislikes, and preferences.",
            "E11.2.P1. Students will be able to pronounce plural and third person '-s' sounds.",
            "E11.2.S1. Students will be able to take part in a dialogue about likes, dislikes, interests and preferences.",
            "E11.2.S2. Students will be able to ask and answer questions about present and past abilities.",
            "E11.2.R1. Students will be able to identify lexis and expressions related to past abilities in a text.",
            "E11.2.R2. Students will be able to paraphrase information in a text about people's choices.",
            "E11.2.W1. Students will be able to write a paragraph about their interests and abilities.",
        ],
        "activities": "Hobby surveys, Jeopardy game, paragraph writing about personal skills.",
    },
    3: {
        "name": "Hard Times",
        "sub": "Describing events happening at the same time in the past, explaining past habits",
        "vocab": "decade, challenge, struggle, overcome, thesis statement, topic sentence, climax, plot, setting",
        "grammar": "Simple Past vs. Past Continuous (when/while/as); Used to / didn't use to (past habits)",
        "outcomes": [
            "E11.3.L1. Students will be able to recognize vocabulary indicating sequence of events in a recorded text.",
            "E11.3.L2. Students will be able to identify events happening at the same time in the past.",
            "E11.3.P1. Students will be able to differentiate between rising and falling intonation.",
            "E11.3.S1. Students will be able to talk about past habits.",
            "E11.3.S2. Students will be able to talk about a personal experience in the past.",
            "E11.3.R1. Students will be able to answer questions about a text on past habits and experiences.",
            "E11.3.R2. Students will be able to analyze a short story (plot, setting, climax, characters) to summarize it.",
            "E11.3.R3. Students will be able to identify thesis statement, topic sentences, and supporting points in an essay.",
            "E11.3.W1. Students will be able to complete missing parts of a short story with their own words.",
        ],
        "activities": "Short story analysis & completion, past habits interviews.",
    },
    4: {
        "name": "What a Life",
        "sub": "Describing places, people, and events in the past; ordering past events",
        "vocab": "masterpiece, empire, graduate, independence, biography, well-known figure, timeline, achievement",
        "grammar": "Past Perfect Tense (had + V3) with before/after/when; Simple Past vs. Past Perfect",
        "outcomes": [
            "E11.4.L1. Students will be able to identify expressions related to ordering past events.",
            "E11.4.L2. Students will be able to put past events in order in a recorded text/video.",
            "E11.4.P1. Students will be able to practice pronunciation of '-ed' sounds.",
            "E11.4.S1. Students will be able to share personal experiences in the past.",
            "E11.4.S2. Students will be able to describe places, people and events in the past.",
            "E11.4.R1. Students will be able to order events in the biography of a famous person.",
            "E11.4.W1. Students will be able to write an essay about a well-known figure from Turkish history.",
        ],
        "activities": "Biographical timelines, essay about a Turkish historical figure.",
    },
    5: {
        "name": "Back to the Past",
        "sub": "Expressing wishes and regrets for past events, talking about unreal past events",
        "vocab": "regret, wish, accident, opportunity, consequence, decision, advice",
        "grammar": "Third Conditional (If + Past Perfect, would/could have + V3); I wish / If only + Past Perfect",
        "outcomes": [
            "E11.5.L1. Students will be able to identify expressions related to unreal past events.",
            "E11.5.L2. Students will be able to determine relevant/irrelevant information about wishes and regrets.",
            "E11.5.P1. Students will be able to practice contraction of had/would ('d).",
            "E11.5.S1. Students will be able to talk about regrets and wishes about past events.",
            "E11.5.S2. Students will be able to ask and answer questions about unreal past events.",
            "E11.5.R1. Students will be able to analyze a text to distinguish expressions of wishes, regrets and unreal past.",
            "E11.5.W1. Students will be able to write opinions and regrets according to #Iwish.",
        ],
        "activities": "#Iwish writing task, letters/e-mails expressing regrets.",
    },
    6: {
        "name": "Open Your Heart",
        "sub": "Expressing degrees of certainty and criticism for past events",
        "vocab": "deduction, criticism, mood, inference, patient, conclusion, advice column",
        "grammar": "Past Modals (should have, could have, must have, might have, can't have + V3)",
        "outcomes": [
            "E11.6.L1. Students will be able to find out speakers' moods and purposes (deduction or criticism).",
            "E11.6.P1. Students will be able to practice pronunciation of contractions in past modals (could've).",
            "E11.6.S1. Students will be able to criticize an action in the past.",
            "E11.6.S2. Students will be able to express inferences from the results of past events.",
            "E11.6.R1. Students will be able to draw conclusions for past events in a text.",
            "E11.6.W1. Students will be able to write a letter to criticize an event/organization.",
        ],
        "activities": "Advice columns, criticism & suggestion matching, letter of criticism.",
    },
    7: {
        "name": "Facts About Türkiye",
        "sub": "Talking about landmarks and monuments, describing cities and historic sites",
        "vocab": "Anıtkabir, Pamukkale, Ephesus, Süleymaniye Mosque, Gallipoli, monument, travertines, architect, hospitality, ritual",
        "grammar": "Passive Voice (Simple Present & Simple Past: is located, was built/designed/founded)",
        "outcomes": [
            "E11.7.L1. Students will be able to recognize information about the description of a monument or historic site.",
            "E11.7.P1. Students will be able to practice pronunciation of /wəz/ and /wɒz/.",
            "E11.7.S1. Students will be able to give a presentation on a monument or historical site.",
            "E11.7.S2. Students will be able to interview a friend about places visited.",
            "E11.7.R1. Students will be able to find specific information in a text describing historical sites in Türkiye.",
            "E11.7.W1. Students will be able to write a blog post recommending places to visit in Türkiye.",
        ],
        "activities": "Travel blog post about Türkiye, monument presentation.",
    },
    8: {
        "name": "Sports",
        "sub": "Reporting news, making interviews, talking about outdoor and extreme sports",
        "vocab": "Paralympic Games, cliff diving, wingsuit, agile, equipment, athlete, championship, extreme sports",
        "grammar": "Reported Speech (statements, questions, reporting verbs: say, tell, announce)",
        "outcomes": [
            "E11.8.L1. Students will be able to identify lexis and jargon about extreme sports.",
            "E11.8.P1. Students will be able to practice rising and falling intonation in questions.",
            "E11.8.S1. Students will be able to exchange opinions about outdoor/extreme sports.",
            "E11.8.S2. Students will be able to ask questions to interview a sportsperson.",
            "E11.8.R1. Students will be able to analyze a text on extreme sports to reorder scrambled paragraphs.",
            "E11.8.W1. Students will be able to write a report on an interview.",
        ],
        "activities": "Sportsperson interview & report writing, scrambled paragraph reading.",
    },
    9: {
        "name": "My Friends",
        "sub": "Describing events, places and people; asking for and giving clarification",
        "vocab": "companion, easygoing, keep promises, clarification, hometown, school magazine, booklet",
        "grammar": "Relative Clauses (Defining & Non-defining: who, which, that, where, whose)",
        "outcomes": [
            "E11.9.L1. Students will be able to organize specific information in a narrative about a person or event.",
            "E11.9.P1. Students will be able to practice assimilation and elision.",
            "E11.9.S1. Students will be able to ask and answer questions to clarify a person or place.",
            "E11.9.R1. Students will be able to scan articles about well-known people for personal details.",
            "E11.9.W1. Students will be able to write a text about teachers and friends for a school magazine.",
            "E11.9.W2. Students will be able to write a booklet to describe their hometown.",
        ],
        "activities": "School magazine article, hometown descriptive booklet.",
    },
    10: {
        "name": "Values and Norms",
        "sub": "Expressing opinions, exchanging ideas, making comments about moral values and norms",
        "vocab": "hospitable, philosopher, wisdom, humanity, inequality, discrimination, respect, tolerance, slogan, moral values",
        "grammar": "Correlative Conjunctions (not only... but also, both... and, either... or, neither... nor)",
        "outcomes": [
            "E11.10.L1. Students will be able to identify the topic and main idea of a recorded text/video.",
            "E11.10.P1. Students will be able to practice /i:/ and /aɪ/ sounds (either/neither).",
            "E11.10.S1. Students will be able to exchange ideas about values and practices.",
            "E11.10.S2. Students will be able to make comments about moral values and norms in different cultures.",
            "E11.10.R1. Students will be able to distinguish main idea from supporting details.",
            "E11.10.W1. Students will be able to write an essay about the importance of values and norms.",
            "E11.10.W2. Students will be able to write slogans about spiritual, moral and social values.",
        ],
        "activities": "Values debate, moral slogans poster, opinion essay.",
    },
}

G11_ASSIGN = [
    (1, 1), (2, 1), (3, 1), (4, 1),
    (5, 2), (6, 2), (7, 2),
    (8, 3), (9, 3), (10, 3),
    (11, 4), (12, 4), (13, 4), (14, 4),
    (15, 5), (16, 5), (17, 5),
    (18, 6), (19, 6), (20, 6), (21, 6),
    (22, 7), (23, 7), (24, 7),
    (25, 8), (26, 8), (27, 8), (28, 8),
    (29, 9), (30, 9), (31, 9), (32, 9),
    (33, 10), (34, 10), (35, 10), (36, 10), (37, "social"),
]

# ============================================================================
# 11. GRADE 12 (NORMAL / 2018 - 4 SAAT)
# ============================================================================
G12_UNITS = {
    1: {
        "name": "Music",
        "sub": "Expressing opinions (agreeing/disagreeing) and music preferences",
        "vocab": "genre, melody, lyrics, rhythm, survey report, majority, tend to agree, preference",
        "grammar": "Opinion & agreement expressions (In my opinion, I tend to agree, I agree/disagree with... on...)",
        "outcomes": [
            "E12.1.L1. Students will be able to detect embedded information in songs/media tools.",
            "E12.1.P1. Students will be able to practice intonation in sentences.",
            "E12.1.S1. Students will be able to exchange ideas about music preferences.",
            "E12.1.S2. Students will be able to agree or disagree by sharing opinions about music.",
            "E12.1.R1. Students will be able to infer people's music preferences from a reading text.",
            "E12.1.R2. Students will be able to analyze surveys/interviews to answer related questions.",
            "E12.1.W1. Students will be able to write a survey report on music preferences.",
        ],
        "activities": "Music preferences survey & report, karaoke/music quiz.",
    },
    2: {
        "name": "Friendship",
        "sub": "Describing personal features, making conclusions, stating reasons",
        "vocab": "generous, supportive, patient, similarity, differ, attitude, in common, deduction",
        "grammar": "Modals of deduction (must/can't be); Comparing similarities & differences (as...as, similar in that...)",
        "outcomes": [
            "E12.2.L1. Students will be able to extract specific information from a conversation between friends.",
            "E12.2.L2. Students will be able to make inferences about qualities of a good friend.",
            "E12.2.P1. Students will be able to practice syllable/word stress.",
            "E12.2.S1. Students will be able to ask and answer questions about personal features.",
            "E12.2.S2. Students will be able to state reasons while giving detailed descriptions.",
            "E12.2.S3. Students will be able to interpret information from graphs, charts, and tables.",
            "E12.2.R1. Students will be able to find irrelevant content in a descriptive text.",
            "E12.2.R2. Students will be able to identify main conclusions in argumentative texts.",
            "E12.2.W1. Students will be able to write an opinion essay about qualities of a good friend.",
        ],
        "activities": "Opinion essay on friendship, chart interpretation.",
    },
    3: {
        "name": "Human Rights",
        "sub": "Expressing ideas on human rights, making suggestions, discussing problems",
        "vocab": "human rights, gender equality, children's rights, disadvantaged, freedom of expression, disabled, motto, slogan",
        "grammar": "Modals of suggestion & obligation (should, ought to, must); Giving solutions",
        "outcomes": [
            "E12.3.L1. Students will be able to guess the meaning of lexis and jargon about human rights.",
            "E12.3.L2. Students will be able to distinguish positive and negative expressions about human rights.",
            "E12.3.P1. Students will be able to practice syllable/word stress.",
            "E12.3.S1. Students will be able to make suggestions about improving human rights.",
            "E12.3.S2. Students will be able to discuss problems of disadvantaged people.",
            "E12.3.R1. Students will be able to find supporting ideas in a text about human rights practices.",
            "E12.3.R2. Students will be able to match paragraphs with correct phrases/visuals.",
            "E12.3.W1. Students will be able to write mottos/slogans about human rights.",
            "E12.3.W2. Students will be able to write an argumentative essay with solutions.",
        ],
        "activities": "Human rights slogans, argumentative essay writing.",
    },
    4: {
        "name": "Coming Soon",
        "sub": "Making predictions, degrees of certainty/uncertainty, cyber games & virtual reality",
        "vocab": "driverless car, carbon footprint, bioenergy, avatar, verify, cyber crime, cyborg, virtual reality, imaginary future",
        "grammar": "Future Tenses (will, be going to, Future Continuous); First Conditional",
        "outcomes": [
            "E12.4.L1. Students will be able to take notes during an informal debate/presentation/seminar.",
            "E12.4.L2. Students will be able to match topics with recorded passages on virtual reality.",
            "E12.4.P1. Students will be able to pronounce reduced forms ('ll, won't).",
            "E12.4.S1. Students will be able to talk about predictions and plans.",
            "E12.4.S2. Students will be able to participate in an informal debate on virtual reality/cyber games.",
            "E12.4.R1. Students will be able to read a text about cyber crimes and rights to distinguish jargon.",
            "E12.4.R2. Students will be able to reorder scrambled steps of a cyber game.",
            "E12.4.W1. Students will be able to write detailed descriptions of an imaginary future.",
            "E12.4.W2. Students will be able to compose a cyber game scenario.",
        ],
        "activities": "Future Cities project, informal debate, cyber game scenario.",
    },
    5: {
        "name": "Psychology",
        "sub": "Describing mood, making suggestions to change negative mood, giving instructions",
        "vocab": "exhausted, concentrate, take a nap, clear your mind, counsellor, relaxation, meditation, tone, mood",
        "grammar": "Suggest + that / V-ing; Why don't you...?; Would rather; Second Conditional (If I had a choice, I would...)",
        "outcomes": [
            "E12.5.L1. Students will be able to list suggestions to change mood in a recorded text.",
            "E12.5.L2. Students will be able to identify speaker's mood and tone.",
            "E12.5.P1. Students will be able to practice sentence intonation and stress.",
            "E12.5.S1. Students will be able to make a role-play between a counsellor and a client.",
            "E12.5.S2. Students will be able to comment on moods using flashcards.",
            "E12.5.S3. Students will be able to use voice levels and intonation for instructions.",
            "E12.5.R1. Students will be able to read a poem loudly reflecting its tone.",
            "E12.5.R2. Students will be able to identify specific information in a real-life text.",
            "E12.5.W1. Students will be able to describe mood through creative writing.",
        ],
        "activities": "Counsellor-client role-play, creative mood writing.",
    },
    6: {
        "name": "Favors",
        "sub": "Making, accepting and declining requests; asking for and responding to favors",
        "vocab": "borrow, lend, charity organization, foundation, scholarship, formal/informal register, announcement",
        "grammar": "Polite requests (Could I...?, Would you mind + V-ing?, Do you mind if...?, I was wondering if...)",
        "outcomes": [
            "E12.6.L1. Students will be able to identify phrases and high-frequency vocabulary related to requests.",
            "E12.6.L2. Students will be able to complete a conversation about favors.",
            "E12.6.P1. Students will be able to practice yod coalescence (Would you / Could you).",
            "E12.6.S1. Students will be able to distinguish formal and informal language in requests.",
            "E12.6.S2. Students will be able to act out a dialogue about requests/favors.",
            "E12.6.R1. Students will be able to scan a text for specific information about a charity.",
            "E12.6.W1. Students will be able to write an announcement inviting people to a charity event.",
            "E12.6.W2. Students will be able to write a scholarship application letter.",
        ],
        "activities": "Charity event announcement, scholarship application letter.",
    },
    7: {
        "name": "News Stories",
        "sub": "Narrating a past event/experience, talking about sequential actions",
        "vocab": "headline, episode, survive, scratch, cohesive devices, meanwhile, following this event, fortunately, unfortunately",
        "grammar": "Narrative tenses (Simple Past, Past Continuous, Past Perfect); Sequencing & cohesive linkers",
        "outcomes": [
            "E12.7.L1. Students will be able to list sequences of past events in a recorded text/video.",
            "E12.7.L2. Students will be able to complete a recorded text using cohesive devices.",
            "E12.7.P1. Students will be able to practice sentence stress appropriately.",
            "E12.7.S1. Students will be able to narrate events in the past.",
            "E12.7.S2. Students will be able to present unusual/odd news stories.",
            "E12.7.R1. Students will be able to list vocabulary for narrating events.",
            "E12.7.R2. Students will be able to reorder past events in a news story.",
            "E12.7.W1. Students will be able to paraphrase news/stories/past events.",
            "E12.7.W2. Students will be able to write a news story or imaginary story.",
        ],
        "activities": "News story writing, comic strips project, oral news presentation.",
    },
    8: {
        "name": "Alternative Energy",
        "sub": "Describing problems, making complaints, offering solutions to environmental/energy problems",
        "vocab": "excessive consumption, urgent solution, alternative energy, solar, wind, wildlife protection, local authority, complaint",
        "grammar": "Polite complaint & solution structures; Linking words of cause/effect (as a result of, in order to)",
        "outcomes": [
            "E12.8.L1. Students will be able to note down solutions to excessive energy consumption.",
            "E12.8.P1. Students will be able to use sentence intonation appropriately.",
            "E12.8.S1. Students will be able to make complaints and offer solutions to environmental problems.",
            "E12.8.S2. Students will be able to participate in an informal debate on alternative energy.",
            "E12.8.R1. Students will be able to summarize a reading passage about alternative energy.",
            "E12.8.R2. Students will be able to analyze a passage to find solutions to environmental problems.",
            "E12.8.W1. Students will be able to write an email/letter of complaint to a local authority.",
            "E12.8.W2. Students will be able to write opinions about alternative energy usage.",
        ],
        "activities": "Letter of complaint, alternative energy debate, environmental poster.",
    },
    9: {
        "name": "Technology",
        "sub": "Talking about things needed to be done (causatives), interviewing about technology",
        "vocab": "format, warranty, hi-tech, influence, online research, gadget, brochure, pros and cons",
        "grammar": "Causatives (have/get something done; make/let/have someone do something)",
        "outcomes": [
            "E12.9.L1. Students will be able to list things needed to be done in a recorded text/video.",
            "E12.9.L2. Students will be able to find the main idea of a video about technological developments.",
            "E12.9.P1. Students will be able to practice word stress correctly.",
            "E12.9.S1. Students will be able to exchange ideas and feelings about technological devices.",
            "E12.9.S2. Students will be able to interview a friend about technology's influence on social life.",
            "E12.9.R1. Students will be able to identify written lexis and jargon on a tech webpage.",
            "E12.9.R2. Students will be able to categorize information in websites, brochures and magazines.",
            "E12.9.W1. Students will be able to write a note asking someone to have something done.",
            "E12.9.W2. Students will be able to write a for-and-against essay discussing technology.",
            "E12.9.W3. Students will be able to write a description of a hi-tech product using linking words.",
        ],
        "activities": "For-and-against essay on technology, hi-tech product brochure.",
    },
    10: {
        "name": "Manners",
        "sub": "Talking about wishes and regrets, apologizing, giving explanations, cultural manners",
        "vocab": "apology, intention, manners, culture, etiquette, regret, polite, considerate",
        "grammar": "I wish / If only (present & past); Should have / shouldn't have; Apology expressions",
        "outcomes": [
            "E12.10.L1. Students will be able to identify phrases about wishes, regrets and apologies.",
            "E12.10.L2. Students will be able to classify manners in a TV/radio program.",
            "E12.10.P1. Students will be able to practice sentence stress correctly.",
            "E12.10.S1. Students will be able to express regrets, wishes and apologies.",
            "E12.10.S2. Students will be able to discuss manners in different cultures.",
            "E12.10.R1. Students will be able to identify main conclusions in argumentative texts.",
            "E12.10.R2. Students will be able to organize events, feelings and wishes in diaries/letters.",
            "E12.10.W1. Students will be able to write a letter, note or report on wishes, regrets and apology.",
            "E12.10.W2. Students will be able to write personal letters describing experiences and feelings.",
        ],
        "activities": "Cross-cultural manners discussion, personal letter of apology/wishes.",
    },
}

G12_ASSIGN = G11_ASSIGN

# ============================================================================
# 12. DYK PLANS (8, 11, 12. SINIF — 1 EYLÜL VE 14 EYLÜL BAŞLANGIÇLI, 2 SAAT)
# ============================================================================
DYK_CALENDAR_SEP1 = [
    {"slot": "d01", "weekNo": 1, "month": "Eylül", "dateLabel": "1–6 Eylül 2026", "start": "2026-09-01", "end": "2026-09-06", "specialDays": ["DYK Kurs Başlangıcı (1 Eylül)"]},
    {"slot": "d02", "weekNo": 2, "month": "Eylül", "dateLabel": "7–13 Eylül 2026", "start": "2026-09-07", "end": "2026-09-13", "specialDays": []},
    {"slot": "d03", "weekNo": 3, "month": "Eylül", "dateLabel": "14–20 Eylül 2026", "start": "2026-09-14", "end": "2026-09-20", "specialDays": ["15 Temmuz Demokrasi ve Millî Birlik Günü", "İlköğretim Haftası"]},
    {"slot": "d04", "weekNo": 4, "month": "Eylül", "dateLabel": "21–27 Eylül 2026", "start": "2026-09-21", "end": "2026-09-27", "specialDays": ["26 Eylül Türk Dil Bayramı"]},
    {"slot": "d05", "weekNo": 5, "month": "Eylül", "dateLabel": "28 Eylül–4 Ekim 2026", "start": "2026-09-28", "end": "2026-10-04", "specialDays": []},
    {"slot": "d06", "weekNo": 6, "month": "Ekim", "dateLabel": "5–11 Ekim 2026", "start": "2026-10-05", "end": "2026-10-11", "specialDays": []},
    {"slot": "d07", "weekNo": 7, "month": "Ekim", "dateLabel": "12–18 Ekim 2026", "start": "2026-10-12", "end": "2026-10-18", "specialDays": []},
    {"slot": "d08", "weekNo": 8, "month": "Ekim", "dateLabel": "19–25 Ekim 2026", "start": "2026-10-19", "end": "2026-10-25", "specialDays": []},
    {"slot": "d09", "weekNo": 9, "month": "Ekim", "dateLabel": "26 Ekim–1 Kasım 2026", "start": "2026-10-26", "end": "2026-11-01", "specialDays": ["29 Ekim Cumhuriyet Bayramı (Resmî Tatil)"]},
    {"slot": "d10", "weekNo": 10, "month": "Kasım", "dateLabel": "2–8 Kasım 2026", "start": "2026-11-02", "end": "2026-11-08", "specialDays": []},
    {"slot": "d11", "weekNo": 11, "month": "Kasım", "dateLabel": "9–15 Kasım 2026", "start": "2026-11-09", "end": "2026-11-15", "specialDays": ["10 Kasım Atatürk'ü Anma Günü ve Atatürk Haftası"]},
    {"slot": "b01", "weekNo": None, "month": "Kasım", "dateLabel": "16–22 Kasım 2026", "start": "2026-11-16", "end": "2026-11-22", "isHoliday": True, "holidayName": "1. Dönem Ara Tatili", "specialDays": ["20 Kasım Dünya Çocuk Hakları Günü"]},
    {"slot": "d12", "weekNo": 12, "month": "Kasım", "dateLabel": "23–29 Kasım 2026", "start": "2026-11-23", "end": "2026-11-29", "specialDays": ["24 Kasım Öğretmenler Günü"]},
    {"slot": "d13", "weekNo": 13, "month": "Aralık", "dateLabel": "30 Kasım–6 Aralık 2026", "start": "2026-11-30", "end": "2026-12-06", "specialDays": ["3 Aralık Dünya Engelliler Günü"]},
    {"slot": "d14", "weekNo": 14, "month": "Aralık", "dateLabel": "7–13 Aralık 2026", "start": "2026-12-07", "end": "2026-12-13", "specialDays": []},
    {"slot": "d15", "weekNo": 15, "month": "Aralık", "dateLabel": "14–20 Aralık 2026", "start": "2026-12-14", "end": "2026-12-20", "specialDays": ["Tutum, Yatırım ve Türk Malları Haftası"]},
    {"slot": "d16", "weekNo": 16, "month": "Aralık", "dateLabel": "21–27 Aralık 2026", "start": "2026-12-21", "end": "2026-12-27", "specialDays": []},
    {"slot": "d17", "weekNo": 17, "month": "Aralık", "dateLabel": "28 Aralık 2026–3 Ocak 2027", "start": "2026-12-28", "end": "2027-01-03", "specialDays": ["1 Ocak Yılbaşı (Resmî Tatil)"]},
    {"slot": "d18", "weekNo": 18, "month": "Ocak", "dateLabel": "4–10 Ocak 2027", "start": "2027-01-04", "end": "2027-01-10", "specialDays": []},
    {"slot": "d19", "weekNo": 19, "month": "Ocak", "dateLabel": "11–17 Ocak 2027", "start": "2027-01-11", "end": "2027-01-17", "specialDays": []},
    {"slot": "d20", "weekNo": 20, "month": "Ocak", "dateLabel": "18–24 Ocak 2027", "start": "2027-01-18", "end": "2027-01-24", "specialDays": ["1. Dönem Sonu"]},
    {"slot": "s01", "weekNo": None, "month": "Ocak", "dateLabel": "25–31 Ocak 2027", "start": "2027-01-25", "end": "2027-01-31", "isHoliday": True, "holidayName": "Yarıyıl Tatili (1. Hafta)", "specialDays": []},
    {"slot": "s02", "weekNo": None, "month": "Şubat", "dateLabel": "1–7 Şubat 2027", "start": "2027-02-01", "end": "2027-02-07", "isHoliday": True, "holidayName": "Yarıyıl Tatili (2. Hafta)", "specialDays": []},
    {"slot": "d21", "weekNo": 21, "month": "Şubat", "dateLabel": "8–14 Şubat 2027", "start": "2027-02-08", "end": "2027-02-14", "specialDays": ["2. Dönem Başlangıcı"]},
    {"slot": "d22", "weekNo": 22, "month": "Şubat", "dateLabel": "15–21 Şubat 2027", "start": "2027-02-15", "end": "2027-02-21", "specialDays": []},
    {"slot": "d23", "weekNo": 23, "month": "Şubat", "dateLabel": "22–28 Şubat 2027", "start": "2027-02-22", "end": "2027-02-28", "specialDays": []},
    {"slot": "d24", "weekNo": 24, "month": "Mart", "dateLabel": "1–7 Mart 2027", "start": "2027-03-01", "end": "2027-03-07", "specialDays": []},
    {"slot": "b02", "weekNo": None, "month": "Mart", "dateLabel": "8–14 Mart 2027", "start": "2027-03-08", "end": "2027-03-14", "isHoliday": True, "holidayName": "2. Dönem Ara Tatili & Ramazan Bayramı (9–11 Mart)", "specialDays": ["12 Mart İstiklâl Marşı'nın Kabulü"]},
    {"slot": "d25", "weekNo": 25, "month": "Mart", "dateLabel": "15–21 Mart 2027", "start": "2027-03-15", "end": "2027-03-21", "specialDays": ["18 Mart Çanakkale Zaferi ve Şehitler Günü"]},
    {"slot": "d26", "weekNo": 26, "month": "Mart", "dateLabel": "22–28 Mart 2027", "start": "2027-03-22", "end": "2027-03-28", "specialDays": []},
    {"slot": "d27", "weekNo": 27, "month": "Mart", "dateLabel": "29 Mart–4 Nisan 2027", "start": "2027-03-29", "end": "2027-04-04", "specialDays": ["Kütüphaneler Haftası"]},
    {"slot": "d28", "weekNo": 28, "month": "Nisan", "dateLabel": "5–11 Nisan 2027", "start": "2027-04-05", "end": "2027-04-11", "specialDays": []},
    {"slot": "d29", "weekNo": 29, "month": "Nisan", "dateLabel": "12–18 Nisan 2027", "start": "2027-04-12", "end": "2027-04-18", "specialDays": []},
    {"slot": "d30", "weekNo": 30, "month": "Nisan", "dateLabel": "19–25 Nisan 2027", "start": "2027-04-19", "end": "2027-04-25", "specialDays": ["23 Nisan Ulusal Egemenlik ve Çocuk Bayramı (Resmî Tatil)"]},
    {"slot": "d31", "weekNo": 31, "month": "Nisan", "dateLabel": "26 Nisan–2 Mayıs 2027", "start": "2027-04-26", "end": "2027-05-02", "specialDays": ["1 Mayıs Emek ve Dayanışma Günü (Resmî Tatil)"]},
    {"slot": "d32", "weekNo": 32, "month": "Mayıs", "dateLabel": "3–9 Mayıs 2027", "start": "2027-05-03", "end": "2027-05-09", "specialDays": []},
    {"slot": "d33", "weekNo": 33, "month": "Mayıs", "dateLabel": "10–16 Mayıs 2027", "start": "2027-05-10", "end": "2027-05-16", "specialDays": ["16 Mayıs Kurban Bayramı 1. Gün"]},
    {"slot": "d34", "weekNo": 34, "month": "Mayıs", "dateLabel": "17–23 Mayıs 2027", "start": "2027-05-17", "end": "2027-05-23", "partialHoliday": "Kurban Bayramı (16–19 Mayıs) & 19 Mayıs Atatürk'ü Anma, Gençlik ve Spor Bayramı", "specialDays": ["Kurban Bayramı (16–19 Mayıs)", "19 Mayıs Atatürk'ü Anma, Gençlik ve Spor Bayramı (Resmî Tatil)"]},
    {"slot": "d35", "weekNo": 35, "month": "Mayıs", "dateLabel": "24–30 Mayıs 2027", "start": "2027-05-24", "end": "2027-05-30", "specialDays": ["29 Mayıs İstanbul'un Fethi"]},
    {"slot": "d36", "weekNo": 36, "month": "Haziran", "dateLabel": "31 Mayıs–6 Haziran 2027", "start": "2027-05-31", "end": "2027-06-06", "specialDays": []},
    {"slot": "d37", "weekNo": 37, "month": "Haziran", "dateLabel": "7–13 Haziran 2027", "start": "2027-06-07", "end": "2027-06-13", "specialDays": ["DYK Kurs Kapanışı (13 Haziran)"]},
]

# 14 Eylül Başlangıçlı DYK: DYK_CALENDAR_SEP1 without first 2 weeks, renumbered 1..35
DYK_CALENDAR_SEP14 = []
_w_idx = 1
for _s in DYK_CALENDAR_SEP1[2:]:
    _copy = dict(_s)
    if _copy.get("isHoliday"):
        DYK_CALENDAR_SEP14.append(_copy)
    else:
        _copy["weekNo"] = _w_idx
        _copy["slot"] = f"d{_w_idx:02d}"
        if _w_idx == 1:
            _copy["specialDays"] = ["DYK Kurs Başlangıcı (14 Eylül)"] + _copy["specialDays"]
        DYK_CALENDAR_SEP14.append(_copy)
        _w_idx += 1


def build_plan_with_calendar(plan_id, grade, plan_type, plan_type_label, title, hours, curriculum_note, calendar_slots, week_map):
    """Builds a full 2026-2027 plan array aligned to a custom calendar (used for DYK Sep 1 / Sep 14)."""
    weeks = []
    for slot in calendar_slots:
        if slot.get("isHoliday"):
            weeks.append({
                "slot": slot["slot"],
                "weekNo": None,
                "month": slot["month"],
                "dateLabel": slot["dateLabel"],
                "start": slot["start"],
                "end": slot["end"],
                "hours": 0,
                "isHoliday": True,
                "holidayName": slot["holidayName"],
                "specialDays": slot["specialDays"],
                "theme": slot["holidayName"],
                "subThemes": "",
                "outcomes": [],
                "notebookSummary": f"{slot['holidayName']} — Kurs yapılmaz.",
                "vocabulary": "",
                "grammar": "",
                "activities": "",
                "assessment": "",
                "sels": "",
                "values": "",
                "literacy": "",
            })
            continue
        wno = slot["weekNo"]
        entry = week_map.get(wno, {})
        is_hol = entry.get("isHoliday", False)
        hol_name = entry.get("holidayName", slot.get("partialHoliday", ""))
        outcomes = entry.get("outcomes", [])
        theme = entry.get("theme", "DYK Genel Tekrar")
        sub = entry.get("subThemes", "")
        nb = entry.get("notebookSummary") or f"{theme} — {sub}"
        weeks.append({
            "slot": slot["slot"],
            "weekNo": wno,
            "month": slot["month"],
            "dateLabel": slot["dateLabel"],
            "start": slot["start"],
            "end": slot["end"],
            "hours": 0 if is_hol else entry.get("hours", hours),
            "isHoliday": is_hol,
            "holidayName": hol_name,
            "specialDays": slot["specialDays"],
            "theme": theme,
            "subThemes": sub,
            "outcomes": outcomes,
            "notebookSummary": nb,
            "vocabulary": entry.get("vocabulary", ""),
            "grammar": entry.get("grammar", ""),
            "activities": entry.get("activities", ""),
            "assessment": entry.get("assessment", ""),
            "sels": "",
            "values": "",
            "literacy": "",
        })
    return {
        "id": plan_id,
        "grade": grade,
        "type": plan_type,
        "typeLabel": plan_type_label,
        "title": title,
        "academicYear": "2026-2027",
        "weeklyHours": hours,
        "curriculumNote": curriculum_note,
        "weeks": weeks,
    }


def build_dyk_plan(grade, start_variant, units):
    """
    start_variant: 'eylul1' (37 weeks, 1 Eyl 2026 - 13 Haz 2027) or 'eylul14' (35 weeks, 14 Eyl 2026 - 13 Haz 2027)
    """
    is_sep1 = start_variant == "eylul1"
    cal = DYK_CALENDAR_SEP1 if is_sep1 else DYK_CALENDAR_SEP14
    total_weeks = 37 if is_sep1 else 35
    exam_focus = "LGS" if grade == 8 else "YDT / YKS"
    unit_prefix = "Unit" if grade == 8 else "Theme"

    # Distribute 10 units evenly across 37 weeks (sep1) or 35 weeks (sep14)
    if is_sep1:
        # 37 weeks: units 1..10 -> [4,4,4,4,4, 4,3,4,3,3] = 37
        counts = [4, 4, 4, 4, 4, 4, 3, 4, 3, 3]
    else:
        # 35 weeks: units 1..10 -> [4,4,3,4,3, 4,3,4,3,3] = 35
        counts = [4, 4, 3, 4, 3, 4, 3, 4, 3, 3]

    wmap = {}
    wno = 1
    for u_no, cnt in enumerate(counts, start=1):
        unit = units[u_no]
        for step in range(cnt):
            phase_label = (
                "Konu Tekrarı ve Kelime Pekiştirme" if step == 0 else
                "Dil Bilgisi ve Beceriler Uygulaması" if step == 1 else
                f"{exam_focus} Odaklı Yeni Nesil Soru Çözümü" if step == 2 else
                f"{exam_focus} Ünite Tarama Testi ve Eksik Tamamlama"
            )
            func_text = pick_week_function_text(grade, u_no, step, cnt)
            wmap[wno] = {
                "theme": f"DYK {unit_prefix} {u_no}: {unit['name']}",
                "subThemes": f"{func_text or unit['sub']} ({phase_label})",
                "outcomes": [f"DYK.{grade}.{u_no}: {unit['name']} — {phase_label}."] + unit["outcomes"],
                "notebookSummary": f"DYK {unit_prefix} {u_no}: {unit['name']} — {func_text or phase_label}",
                "vocabulary": unit["vocab"],
                "grammar": unit["grammar"],
                "activities": f"{unit['activities']} + {exam_focus} soru çözüm ve pekiştirme etkinlikleri.",
                "assessment": f"{exam_focus} kazanım kavrama testi, konu tarama ve yanlış analizi.",
            }
            wno += 1

    start_label = "1 Eylül Başlangıçlı" if is_sep1 else "14 Eylül Başlangıçlı"
    start_range = "1 Eylül 2026 – 13 Haziran 2027" if is_sep1 else "14 Eylül 2026 – 13 Haziran 2027"
    plan_type = "dyk-eylul1" if is_sep1 else "dyk-eylul14"
    plan_type_label = f"DYK ({start_label})"
    return build_plan_with_calendar(
        f"{grade}-{plan_type}",
        grade,
        plan_type,
        plan_type_label,
        f"{grade}. Sınıf DYK İngilizce Yıllık Planı ({start_label})",
        2,
        f"2026-2027 MEB Destekleme ve Yetiştirme Kursları (DYK) Yönergesi ({start_range}, haftada 2 saat, {exam_focus} destekli) esas alınarak hazırlanmıştır.",
        cal,
        wmap,
    )


# ============================================================================
# 13. BEP PLANS (2-12. SINIF) - Derived cleanly from each grade's core plan
# ============================================================================
def build_bep_from_core(core_plan):
    grade = core_plan["grade"]
    bep_weeks = []
    for w in core_plan["weeks"]:
        if w["isHoliday"]:
            bep_weeks.append(dict(w))
            continue
        theme = w["theme"]
        sub = w["subThemes"]
        # Create simplified BEP UDA/KDA outcomes
        vocab_short = ", ".join([v.strip() for v in w["vocabulary"].split(",")[:8] if v.strip()])
        if "Orientation" in theme or "Revision" in theme or "Sosyal" in theme or "Okul Temelli" in theme:
            bep_outcomes = [
                f"BEP.{grade}.{w['weekNo']}: Öğrenci, öğretmen rehberliğinde temel sınıf içi yönergelere ve görsel destekli tekrar etkinliklerine katılır."
            ]
            nb = f"BEP ({grade}. Sınıf) — {theme}: Görsel destekli uyum ve tekrar etkinlikleri."
        else:
            bep_outcomes = [
                f"BEP.{grade}.{w['weekNo']}.1 (UDA): Öğrenci, \"{theme}\" temasına ait en temel kelimeleri görsel/işitsel destekle tanır ve eşleştirir.",
                f"BEP.{grade}.{w['weekNo']}.2 (KDA): Öğrenci, öğretmen modellemesiyle tema ile ilgili 2–3 kelimelik basit ifadeleri tekrar eder veya işaret eder.",
            ]
            nb = f"BEP ({grade}. Sınıf) — {theme}: Görsel eşleştirme, temel kelime tanıma ve modelleme ile basit ifade tekrarı."
        bep_weeks.append({
            "slot": w["slot"],
            "weekNo": w["weekNo"],
            "month": w["month"],
            "dateLabel": w["dateLabel"],
            "start": w["start"],
            "end": w["end"],
            "hours": w["hours"],
            "isHoliday": False,
            "holidayName": w["holidayName"],
            "specialDays": w["specialDays"],
            "theme": f"BEP · {theme}",
            "subThemes": sub or "Bireyselleştirilmiş temel kazanım desteği",
            "outcomes": bep_outcomes,
            "notebookSummary": nb,
            "vocabulary": vocab_short,
            "grammar": "Kısa ve görsel destekli kalıplar (öğrenci düzeyine göre uyarlanır).",
            "activities": "Görsel kartlarla eşleştirme, boyama/işaretleme, sesli tekrar, akran ve öğretmen rehberliği.",
            "assessment": "Ölçüt bağımlı gözlem formu, görsel eşleştirme kontrol listesi, sözlü/işaretli katılım.",
            "sels": "",
            "values": "",
            "literacy": "",
        })
    return {
        "id": f"{grade}-bep",
        "grade": grade,
        "type": "bep",
        "typeLabel": "BEP Yıllık Planı",
        "title": f"{grade}. Sınıf İngilizce BEP (Bireyselleştirilmiş Eğitim Programı) Yıllık Planı",
        "academicYear": "2026-2027",
        "weeklyHours": core_plan["weeklyHours"],
        "curriculumNote": f"2026-2027 MEB Özel Eğitim Hizmetleri Yönetmeliği ve {grade}. Sınıf İngilizce Programı esas alınarak kaynaştırma/BEP öğrencileri için uyarlanmıştır.",
        "weeks": bep_weeks,
    }


def main():
    plans = []

    # Core 2-12
    p2 = build_plan("2-maarif", 2, "maarif", "Maarif Modeli", "2. Sınıf İngilizce Yıllık Planı (Maarif Modeli)", 2, "2026-2027 Türkiye Yüzyılı Maarif Modeli İlkokul 2. Sınıf İngilizce Dersi Öğretim Programı.", make_maarif_grade_weeks(2, 2, G2_THEMES, G2_SCHEDULE))
    p3 = build_plan("3-maarif", 3, "maarif", "Maarif Modeli", "3. Sınıf İngilizce Yıllık Planı (Maarif Modeli)", 2, "2026-2027 Türkiye Yüzyılı Maarif Modeli İlkokul 3. Sınıf İngilizce Dersi Öğretim Programı.", make_maarif_grade_weeks(3, 2, G3_THEMES, G3_SCHEDULE))
    p4 = build_plan("4-normal", 4, "normal", "Normal Plan (MEB)", "4. Sınıf İngilizce Yıllık Planı", 2, "2026-2027 MEB İlkokul 4. Sınıf İngilizce Dersi Öğretim Programı.", make_normal_grade_weeks(4, 2, G4_UNITS, G4_ASSIGN))
    p5 = build_plan("5-maarif", 5, "maarif", "Maarif Modeli", "5. Sınıf İngilizce Yıllık Planı (Maarif Modeli)", 3, "2026-2027 Türkiye Yüzyılı Maarif Modeli Ortaokul 5. Sınıf İngilizce Dersi Öğretim Programı.", make_maarif_grade_weeks(5, 3, G5_THEMES, G5_SCHEDULE))
    p6 = build_plan("6-maarif", 6, "maarif", "Maarif Modeli", "6. Sınıf İngilizce Yıllık Planı (Maarif Modeli)", 3, "2026-2027 Türkiye Yüzyılı Maarif Modeli Ortaokul 6. Sınıf İngilizce Dersi Öğretim Programı.", make_maarif_grade_weeks(6, 3, G6_THEMES, G6_SCHEDULE))
    p7 = build_plan("7-normal", 7, "normal", "Normal Plan (MEB)", "7. Sınıf İngilizce Yıllık Planı", 4, "2026-2027 MEB Ortaokul 7. Sınıf İngilizce Dersi Öğretim Programı.", make_normal_grade_weeks(7, 4, G7_UNITS, G7_ASSIGN))
    p8 = build_plan("8-normal", 8, "normal", "Normal Plan (MEB)", "8. Sınıf İngilizce Yıllık Planı", 4, "2026-2027 MEB Ortaokul 8. Sınıf İngilizce Dersi Öğretim Programı.", make_normal_grade_weeks(8, 4, G8_UNITS, G8_ASSIGN))
    p9 = build_plan("9-maarif", 9, "maarif", "Maarif Modeli", "9. Sınıf İngilizce Yıllık Planı (Maarif Modeli)", 4, "2026-2027 Türkiye Yüzyılı Maarif Modeli Lise 9. Sınıf İngilizce Dersi Öğretim Programı.", make_maarif_grade_weeks(9, 4, G9_THEMES, G9_SCHEDULE))
    p10 = build_plan("10-maarif", 10, "maarif", "Maarif Modeli", "10. Sınıf İngilizce Yıllık Planı (Maarif Modeli)", 4, "2026-2027 Türkiye Yüzyılı Maarif Modeli Lise 10. Sınıf İngilizce Dersi Öğretim Programı.", make_maarif_grade_weeks(10, 4, G10_THEMES, G10_SCHEDULE))
    p11 = build_plan("11-normal", 11, "normal", "Normal Plan (MEB)", "11. Sınıf İngilizce Yıllık Planı", 4, "2026-2027 MEB Ortaöğretim 11. Sınıf İngilizce Dersi Öğretim Programı.", make_normal_grade_weeks(11, 4, G11_UNITS, G11_ASSIGN))
    p12 = build_plan("12-normal", 12, "normal", "Normal Plan (MEB)", "12. Sınıf İngilizce Yıllık Planı", 4, "2026-2027 MEB Ortaöğretim 12. Sınıf İngilizce Dersi Öğretim Programı.", make_normal_grade_weeks(12, 4, G12_UNITS, G12_ASSIGN))

    core_plans = [p2, p3, p4, p5, p6, p7, p8, p9, p10, p11, p12]
    plans.extend(core_plans)

    # Seçmeli İngilizce (5, 6, 7, 8 - 2 saat)
    s5 = build_plan("5-secmeli", 5, "secmeli", "Seçmeli İngilizce", "5. Sınıf Seçmeli İngilizce Yıllık Planı (Maarif Modeli)", 2, "2026-2027 Türkiye Yüzyılı Maarif Modeli Ortaokul 5. Sınıf Seçmeli İngilizce (2 Saat) Yıllık Planı.", make_maarif_grade_weeks(5, 2, G5_THEMES, G5_SCHEDULE))
    s6 = build_plan("6-secmeli", 6, "secmeli", "Seçmeli İngilizce", "6. Sınıf Seçmeli İngilizce Yıllık Planı (Maarif Modeli)", 2, "2026-2027 Türkiye Yüzyılı Maarif Modeli Ortaokul 6. Sınıf Seçmeli İngilizce (2 Saat) Yıllık Planı.", make_maarif_grade_weeks(6, 2, G6_THEMES, G6_SCHEDULE))
    s7 = build_plan("7-secmeli", 7, "secmeli", "Seçmeli İngilizce", "7. Sınıf Seçmeli İngilizce Yıllık Planı", 2, "2026-2027 MEB Ortaokul 7. Sınıf Seçmeli İngilizce (2 Saat) Yıllık Planı.", make_normal_grade_weeks(7, 2, G7_UNITS, G7_ASSIGN))
    s8 = build_plan("8-secmeli", 8, "secmeli", "Seçmeli İngilizce", "8. Sınıf Seçmeli İngilizce Yıllık Planı", 2, "2026-2027 MEB Ortaokul 8. Sınıf Seçmeli İngilizce (2 Saat) Yıllık Planı.", make_normal_grade_weeks(8, 2, G8_UNITS, G8_ASSIGN))
    plans.extend([s5, s6, s7, s8])

    # DYK (8, 11, 12. Sınıf — 1 Eylül & 14 Eylül Başlangıçlı)
    plans.append(build_dyk_plan(8, "eylul1", G8_UNITS))
    plans.append(build_dyk_plan(8, "eylul14", G8_UNITS))
    plans.append(build_dyk_plan(11, "eylul1", G11_UNITS))
    plans.append(build_dyk_plan(11, "eylul14", G11_UNITS))
    plans.append(build_dyk_plan(12, "eylul1", G12_UNITS))
    plans.append(build_dyk_plan(12, "eylul14", G12_UNITS))

    # BEP (2-12. Sınıf)
    for cp in core_plans:
        plans.append(build_bep_from_core(cp))

    dataset = {
        "academicYear": "2026-2027",
        "brand": "Diji-Medu",
        "brandUrl": "https://dijimedu.com",
        "generatedAt": "2026-12-28",
        "holidays": PUBLIC_HOLIDAY_DATES,
        "plans": plans,
    }

    raw = json.dumps(dataset, ensure_ascii=False, separators=(",", ":"))

    # Strict third-party trace audit
    forbidden = [
        "yeshocam", "ingilizceciyiz", "okan gültekin", "umut durmuşoğlu",
        "erdal kömürcü", "atatürk ortaokulu", "atatürk ilkokulu", "atatürk anadolu lisesi",
    ]
    low = raw.lower()
    for word in forbidden:
        assert word not in low, f"FORBIDDEN THIRD-PARTY TRACE FOUND: {word}"

    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        f.write(raw)

    print(f"OK: Generated {len(plans)} plans -> {OUT_PATH} ({len(raw):,} bytes, 0 third-party traces)")


if __name__ == "__main__":
    main()
