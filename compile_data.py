import os
import re
import glob
import json
import sys

# Ensure UTF-8 console output
sys.stdout.reconfigure(encoding='utf-8')

workspace_dir = r"d:\MHSET_Math"
output_dir = os.path.join(workspace_dir, "mock_test_app")
os.makedirs(output_dir, exist_ok=True)

mock_test_files = glob.glob(os.path.join(workspace_dir, "Mock_Tests_*.md"))
past_paper_files = [
    os.path.join(workspace_dir, "MHSET_APRIL_2024_Questions (1).md"),
    os.path.join(workspace_dir, "MHSET_JUNE_2019_A_Questions (1).md"),
    os.path.join(workspace_dir, "MHSET_JUNE_2020_A_Questions.md"),
    os.path.join(workspace_dir, "MHSET_JUNE_2025_A_Questions (1).md"),
    os.path.join(workspace_dir, "MHSET_MARCH_2023_A_Questions (1).md"),
    os.path.join(workspace_dir, "MHSET_SEPTEMBER_2021_A_Questions.md")
]

# Map domain file suffix to domain prefix and range in past papers
domain_config = {
    "D1_Analysis.md": {"prefix": "1", "range": (1, 10), "title": "Analysis"},
    "D2_Linear_Algebra.md": {"prefix": "2", "range": (11, 20), "title": "Linear Algebra"},
    "D3_Complex_Analysis.md": {"prefix": "3", "range": (21, 34), "title": "Complex Analysis"},
    "D4_Algebra.md": {"prefix": "4", "range": (35, 48), "title": "Algebra"},
    "D5_Topology.md": {"prefix": "5", "range": (49, 60), "title": "Topology"},
    "D6_ODEs.md": {"prefix": "6", "range": (61, 67), "title": "Ordinary Differential Equations"},
    "D7_PDEs.md": {"prefix": "7", "range": (68, 75), "title": "Partial Differential Equations"},
    "D8_Numerical_Analysis.md": {"prefix": "8", "range": (76, 81), "title": "Numerical Analysis"},
    "D9_Calculus_of_Variations.md": {"prefix": "9", "range": (82, 87), "title": "Calculus of Variations"},
    "D10_Integral_Equations.md": {"prefix": "10", "range": (88, 93), "title": "Linear Integral Equations"},
    "D11_Classical_Mechanics.md": {"prefix": "11", "range": (94, 100), "title": "Classical Mechanics"}
}

def clean_text(text):
    if not text:
        return ""
    text = re.sub(r'\s+', ' ', text).strip()
    return text

def get_keywords(text):
    text = text.lower()
    words = re.findall(r'[a-zA-Z0-9]+', text)
    stopwords = {"the", "a", "an", "and", "or", "but", "is", "are", "was", "were", "of", "to", "for", "in", "on", "at", "by", "with", "from", "that", "which", "then", "if", "has", "have", "had", "be", "been"}
    return set(w for w in words if len(w) > 2 and w not in stopwords)

# Parse past papers questions
def parse_past_paper(filepath):
    filename = os.path.basename(filepath)
    with open(filepath, "r", encoding="utf-8") as f:
        content = f.read()
    
    raw_qs = re.split(r'(?:\*\*Q|###\s*Q|Q)(\d+)\.[\s*]*', content)
    parsed_qs = []
    
    if len(raw_qs) > 1:
        for i in range(1, len(raw_qs), 2):
            q_num_str = raw_qs[i]
            q_body = raw_qs[i+1] if i+1 < len(raw_qs) else ""
            
            lines = q_body.strip().split("\n")
            q_text_lines = []
            for line in lines:
                line_stripped = line.strip()
                if line_stripped.startswith(("A)", "B)", "C)", "D)", "(A)", "(B)", "(C)", "(D)")):
                    break
                if line_stripped.startswith("---") or line_stripped.startswith("##"):
                    break
                q_text_lines.append(line)
            
            q_text = clean_text(" ".join(q_text_lines))
            parsed_qs.append({
                "paper": filename,
                "q_num": int(q_num_str),
                "text": q_text
            })
    return parsed_qs

print("Parsing past question papers for frequency calculation...")
all_past_qs_by_paper = []
for filepath in past_paper_files:
    if os.path.exists(filepath):
        all_past_qs_by_paper.append(parse_past_paper(filepath))

def calculate_frequency(mock_text, domain_info):
    mock_keywords = get_keywords(mock_text)
    if not mock_keywords:
        return 0
    
    start_r, end_r = domain_info["range"]
    times_asked = 0
    
    for paper_qs in all_past_qs_by_paper:
        matched_in_paper = False
        for pq in paper_qs:
            # Only match questions in the correct topic range for this paper
            if start_r <= pq["q_num"] <= end_r:
                pq_keywords = get_keywords(pq["text"])
                if not pq_keywords:
                    continue
                overlap = mock_keywords.intersection(pq_keywords)
                score = len(overlap) / len(mock_keywords.union(pq_keywords))
                if score > 0.22: # threshold for matching template
                    matched_in_paper = True
                    break
        if matched_in_paper:
            times_asked += 1
            
    return times_asked

# Parse all mock tests
compiled_data = {
    "domains": {}
}

for filepath in sorted(mock_test_files):
    filename = os.path.basename(filepath)
    domain_suffix = filename.replace("Mock_Tests_", "")
    
    if domain_suffix not in domain_config:
        continue
    
    domain_info = domain_config[domain_suffix]
    domain_key = domain_suffix.replace(".md", "")
    
    print(f"Compiling mock tests for {domain_info['title']}...")
    
    with open(filepath, "r", encoding="utf-8") as f:
        content = f.read()
    
    mock_tests_raw = re.split(r'## Mock Test (\d+)', content)
    header_info = mock_tests_raw[0]
    mock_tests_raw = mock_tests_raw[1:]
    
    tests_list = []
    
    for i in range(0, len(mock_tests_raw), 2):
        test_num = int(mock_tests_raw[i])
        test_content = mock_tests_raw[i+1]
        
        q_pattern = r'### Q(\d+)\.\s*\[Subdomain:\s*([0-9.]+)\s*\|\s*(\w+)\]'
        questions_raw = re.split(r'### Q\d+\.', test_content)
        q_headers = re.findall(q_pattern, test_content)
        questions_bodies = questions_raw[1:]
        
        test_questions = []
        for q_hdr, q_body in zip(q_headers, questions_bodies):
            q_num = int(q_hdr[0])
            subdomain = q_hdr[1].strip()
            difficulty = q_hdr[2].strip()
            
            lines = q_body.strip().split("\n")
            q_text_lines = []
            options = []
            answer = ""
            solution = ""
            state = "text"
            
            for line in lines:
                line_stripped = line.strip()
                if line_stripped.startswith(("A)", "B)", "C)", "D)", "(A)", "(B)", "(C)", "(D)")):
                    state = "options"
                    options.append(line_stripped)
                elif line_stripped.startswith("**Answer:**"):
                    state = "answer"
                    answer = line_stripped.replace("**Answer:**", "").strip()
                    # Clean up brackets from answer if present
                    answer = answer.replace("(", "").replace(")", "")
                elif line_stripped.startswith("**Solution:**"):
                    state = "solution"
                    solution = line_stripped.replace("**Solution:**", "").strip()
                else:
                    if state == "text":
                        q_text_lines.append(line)
                    elif state == "solution":
                        solution += " " + line_stripped
            
            q_text = clean_text(" ".join(q_text_lines))
            solution = clean_text(solution)
            
            freq = calculate_frequency(q_text, domain_info)
            
            test_questions.append({
                "q_num": q_num,
                "subdomain": subdomain,
                "difficulty": difficulty,
                "text": q_text,
                "options": options,
                "answer": answer,
                "solution": solution,
                "frequency": freq
            })
            
        tests_list.append({
            "test_num": test_num,
            "questions": test_questions
        })
        
    compiled_data["domains"][domain_key] = {
        "title": domain_info["title"],
        "tests": tests_list
    }

# Save output
json_path = os.path.join(output_dir, "questions.json")
with open(json_path, "w", encoding="utf-8") as f:
    json.dump(compiled_data, f, ensure_ascii=False, indent=2)

print(f"Data compilation complete! Saved {len(compiled_data['domains'])} domains to {json_path}")
