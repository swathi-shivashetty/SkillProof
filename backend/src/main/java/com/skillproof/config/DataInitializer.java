package com.skillproof.config;

import com.skillproof.model.*;
import com.skillproof.model.enums.*;
import com.skillproof.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final SkillRepository skillRepository;
    private final CodingQuestionRepository questionRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(
            UserRepository userRepository,
            SkillRepository skillRepository,
            CodingQuestionRepository questionRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.skillRepository = skillRepository;
        this.questionRepository = questionRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        seedSkills();
        seedCodingQuestions();
        seedUsers();
    }

    private void seedSkills() {
        List<String[]> catalog = List.of(
                new String[]{"Java", "Programming Languages", "Object-oriented and enterprise Java development"},
                new String[]{"Python", "Programming Languages", "General-purpose, scripting, and ML development"},
                new String[]{"C++", "Programming Languages", "Systems programming and competitive algorithms"},
                new String[]{"C", "Programming Languages", "Low-level systems and embedded programming"},
                new String[]{"JavaScript", "Programming Languages", "Modern ES6+ client and server scripting"},
                new String[]{"React.js", "Web Development", "Component-based single page web applications"},
                new String[]{"Spring Boot", "Web Development", "Enterprise Java REST APIs and microservices"},
                new String[]{"HTML5 & CSS3", "Web Development", "Semantic markup and responsive Tailwind/CSS styling"},
                new String[]{"MySQL", "Database Management", "Relational schema design, indexing, and SQL optimization"},
                new String[]{"PostgreSQL", "Database Management", "Advanced relational and JSONB database management"},
                new String[]{"AWS Cloud", "Cloud Computing", "EC2, S3, IAM, and cloud-native deployments"},
                new String[]{"Docker", "Cloud Computing", "Containerization and reproducible deployment workflows"},
                new String[]{"Machine Learning", "Artificial Intelligence", "Supervised and unsupervised predictive modeling"},
                new String[]{"Natural Language Processing", "Artificial Intelligence", "Text processing and transformer pipelines"},
                new String[]{"Data Analysis", "Data Science", "Pandas, NumPy, and statistical visualization"},
                new String[]{"Computer Networks", "Networking", "TCP/IP, HTTP, DNS, routing, and network security"},
                new String[]{"Technical Communication", "Communication", "Clear documentation, presentations, and collaboration"},
                new String[]{"Data Structures & Algorithms", "Problem Solving", "Algorithmic complexity and problem solving"}
        );

        for (String[] item : catalog) {
            if (skillRepository.findByNameIgnoreCase(item[0]).isEmpty()) {
                Skill s = new Skill();
                s.setName(item[0]);
                s.setCategory(item[1]);
                s.setDescription(item[2]);
                skillRepository.save(s);
            }
        }
    }

    private void seedCodingQuestions() {
        if (questionRepository.count() > 0) return;

        CodingQuestion q1 = new CodingQuestion();
        q1.setTitle("Reverse a String");
        q1.setSlug("reverse-string");
        q1.setDifficulty(Difficulty.Easy);
        q1.setTopic("Strings");
        q1.setDescription("Given a string S from standard input, print the reversed string to standard output.");
        q1.setInputFormat("A single line containing string S (1 <= |S| <= 1000).");
        q1.setOutputFormat("Print the reversed string.");
        q1.setConstraintsText("1 <= |S| <= 1000");
        q1.setSampleInput("SkillProof");
        q1.setSampleOutput("foorPllikS");
        q1.setTestCasesJson("""
                [
                  {"input":"SkillProof","expectedOutput":"foorPllikS","hidden":false},
                  {"input":"hello world","expectedOutput":"dlrow olleh","hidden":false},
                  {"input":"racecar","expectedOutput":"racecar","hidden":true},
                  {"input":"Java21","expectedOutput":"12avaJ","hidden":true}
                ]""");
        q1.setStarterCodeJson("""
                {
                  "python": "s = input()\\nprint(s[::-1])",
                  "java": "import java.util.*;\\npublic class Main {\\n    public static void main(String[] args) {\\n        Scanner sc = new Scanner(System.in);\\n        String s = sc.nextLine();\\n        System.out.println(new StringBuilder(s).reverse());\\n    }\\n}",
                  "c": "#include <stdio.h>\\n#include <string.h>\\nint main() {\\n    char s[1005];\\n    fgets(s, sizeof(s), stdin);\\n    s[strcspn(s, \\"\\\\r\\\\n\\")] = 0;\\n    int n = strlen(s);\\n    for(int i = n - 1; i >= 0; i--) putchar(s[i]);\\n    return 0;\\n}",
                  "cpp": "#include <bits/stdc++.h>\\nusing namespace std;\\nint main() {\\n    string s;\\n    getline(cin, s);\\n    reverse(s.begin(), s.end());\\n    cout << s << endl;\\n    return 0;\\n}"
                }""");
        questionRepository.save(q1);

        CodingQuestion q2 = new CodingQuestion();
        q2.setTitle("Sum of Array Elements");
        q2.setSlug("sum-of-array");
        q2.setDifficulty(Difficulty.Easy);
        q2.setTopic("Arrays");
        q2.setDescription("Given an integer N followed by N space-separated integers, compute and print their total sum.");
        q2.setInputFormat("First line: integer N. Second line: N space-separated integers.");
        q2.setOutputFormat("Single integer representing the sum.");
        q2.setConstraintsText("1 <= N <= 10000, -10^5 <= A[i] <= 10^5");
        q2.setSampleInput("5\n1 2 3 4 5");
        q2.setSampleOutput("15");
        q2.setTestCasesJson("""
                [
                  {"input":"5\\n1 2 3 4 5","expectedOutput":"15","hidden":false},
                  {"input":"3\\n-5 10 -2","expectedOutput":"3","hidden":false},
                  {"input":"4\\n100 200 300 400","expectedOutput":"1000","hidden":true},
                  {"input":"1\\n-42","expectedOutput":"-42","hidden":true}
                ]""");
        q2.setStarterCodeJson("""
                {
                  "python": "n = int(input())\\narr = list(map(int, input().split()))\\nprint(sum(arr))",
                  "java": "import java.util.*;\\npublic class Main {\\n    public static void main(String[] args) {\\n        Scanner sc = new Scanner(System.in);\\n        int n = sc.nextInt();\\n        long sum = 0;\\n        for(int i = 0; i < n; i++) sum += sc.nextLong();\\n        System.out.println(sum);\\n    }\\n}",
                  "c": "#include <stdio.h>\\nint main() {\\n    int n; scanf(\\"%d\\", &n);\\n    long long sum = 0, x;\\n    for(int i = 0; i < n; i++) { scanf(\\"%lld\\", &x); sum += x; }\\n    printf(\\"%lld\\\\n\\", sum);\\n    return 0;\\n}",
                  "cpp": "#include <bits/stdc++.h>\\nusing namespace std;\\nint main() {\\n    int n; cin >> n;\\n    long long sum = 0, x;\\n    while(n--) { cin >> x; sum += x; }\\n    cout << sum << endl;\\n    return 0;\\n}"
                }""");
        questionRepository.save(q2);

        CodingQuestion q3 = new CodingQuestion();
        q3.setTitle("Two Sum Indices");
        q3.setSlug("two-sum-indices");
        q3.setDifficulty(Difficulty.Medium);
        q3.setTopic("Hashing & Arrays");
        q3.setDescription("Given N integers and a target sum T, find 0-based indices i < j such that nums[i] + nums[j] == T. Print the two indices separated by a space.");
        q3.setInputFormat("Line 1: N and T. Line 2: N space-separated integers.");
        q3.setOutputFormat("Two space-separated integers i and j.");
        q3.setConstraintsText("2 <= N <= 10^4, guaranteed one valid pair.");
        q3.setSampleInput("4 9\n2 7 11 15");
        q3.setSampleOutput("0 1");
        q3.setTestCasesJson("""
                [
                  {"input":"4 9\\n2 7 11 15","expectedOutput":"0 1","hidden":false},
                  {"input":"3 6\\n3 2 4","expectedOutput":"1 2","hidden":false},
                  {"input":"5 10\\n1 4 6 8 9","expectedOutput":"1 2","hidden":true},
                  {"input":"2 0\\n-5 5","expectedOutput":"0 1","hidden":true}
                ]""");
        q3.setStarterCodeJson("""
                {
                  "python": "n, target = map(int, input().split())\\nnums = list(map(int, input().split()))\\nseen = {}\\nfor i, x in enumerate(nums):\\n    if target - x in seen:\\n        print(seen[target - x], i)\\n        break\\n    seen[x] = i",
                  "java": "import java.util.*;\\npublic class Main {\\n    public static void main(String[] args) {\\n        Scanner sc = new Scanner(System.in);\\n        int n = sc.nextInt(), target = sc.nextInt();\\n        Map<Integer, Integer> map = new HashMap<>();\\n        for(int i = 0; i < n; i++) {\\n            int x = sc.nextInt();\\n            if(map.containsKey(target - x)) { System.out.println(map.get(target - x) + \\" \\" + i); return; }\\n            map.put(x, i);\\n        }\\n    }\\n}",
                  "c": "#include <stdio.h>\\nint main() {\\n    int n, t; scanf(\\"%d %d\\", &n, &t);\\n    int a[10005];\\n    for(int i=0;i<n;i++) scanf(\\"%d\\", &a[i]);\\n    for(int i=0;i<n;i++) for(int j=i+1;j<n;j++) if(a[i]+a[j]==t){ printf(\\"%d %d\\\\n\\", i, j); return 0; }\\n    return 0;\\n}",
                  "cpp": "#include <bits/stdc++.h>\\nusing namespace std;\\nint main() {\\n    int n, t; cin >> n >> t;\\n    unordered_map<int,int> mp;\\n    for(int i=0;i<n;i++){ int x; cin >> x; if(mp.count(t-x)){ cout << mp[t-x] << \\" \\" << i << endl; return 0; } mp[x]=i; }\\n    return 0;\\n}"
                }""");
        questionRepository.save(q3);

        CodingQuestion q4 = new CodingQuestion();
        q4.setTitle("Longest Valid Parentheses");
        q4.setSlug("longest-valid-parentheses");
        q4.setDifficulty(Difficulty.Hard);
        q4.setTopic("Dynamic Programming & Stacks");
        q4.setDescription("Given a string containing just the characters '(' and ')', print the length of the longest valid (well-formed) parentheses substring.");
        q4.setInputFormat("A single line string S consisting only of '(' and ')'.");
        q4.setOutputFormat("Single integer representing the maximum valid length.");
        q4.setConstraintsText("0 <= |S| <= 30000");
        q4.setSampleInput(")()())");
        q4.setSampleOutput("4");
        q4.setTestCasesJson("""
                [
                  {"input":")()())","expectedOutput":"4","hidden":false},
                  {"input":"(()","expectedOutput":"2","hidden":false},
                  {"input":"()(()","expectedOutput":"2","hidden":true},
                  {"input":"((()))()","expectedOutput":"8","hidden":true}
                ]""");
        q4.setStarterCodeJson("""
                {
                  "python": "s = input().strip()\\nstack = [-1]\\nbest = 0\\nfor i, ch in enumerate(s):\\n    if ch == '(':\\n        stack.append(i)\\n    else:\\n        stack.pop()\\n        if not stack:\\n            stack.append(i)\\n        else:\\n            best = max(best, i - stack[-1])\\nprint(best)",
                  "java": "import java.util.*;\\npublic class Main {\\n    public static void main(String[] args) {\\n        Scanner sc = new Scanner(System.in);\\n        String s = sc.hasNextLine() ? sc.nextLine().trim() : \\"\\";\\n        Deque<Integer> st = new ArrayDeque<>();\\n        st.push(-1);\\n        int best = 0;\\n        for(int i = 0; i < s.length(); i++) {\\n            if(s.charAt(i) == '(') st.push(i);\\n            else { st.pop(); if(st.isEmpty()) st.push(i); else best = Math.max(best, i - st.peek()); }\\n        }\\n        System.out.println(best);\\n    }\\n}",
                  "c": "#include <stdio.h>\\n#include <string.h>\\nint st[30005];\\nint main() {\\n    char s[30005];\\n    if(!fgets(s, sizeof(s), stdin)) { printf(\\"0\\\\n\\"); return 0; }\\n    s[strcspn(s, \\"\\\\r\\\\n\\")] = 0;\\n    int top = 0, best = 0; st[0] = -1;\\n    for(int i = 0; s[i]; i++) {\\n        if(s[i] == '(') st[++top] = i;\\n        else { top--; if(top < 0) st[top = 0] = i; else if(i - st[top] > best) best = i - st[top]; }\\n    }\\n    printf(\\"%d\\\\n\\", best);\\n    return 0;\\n}",
                  "cpp": "#include <bits/stdc++.h>\\nusing namespace std;\\nint main() {\\n    string s; getline(cin, s);\\n    stack<int> st; st.push(-1); int best = 0;\\n    for(int i=0;i<(int)s.size();i++){ if(s[i]=='(') st.push(i); else { st.pop(); if(st.empty()) st.push(i); else best = max(best, i - st.top()); } }\\n    cout << best << endl;\\n    return 0;\\n}"
                }""");
        questionRepository.save(q4);
    }

    private void seedUsers() {
        // Ensure default administrator account exists in the database
        if (userRepository.findByEmailIgnoreCase("admin@skillproof.edu").isEmpty()) {
            User admin = new User();
            admin.setFullName("Platform Administrator");
            admin.setEmail("admin@skillproof.edu");
            admin.setPasswordHash(passwordEncoder.encode("Admin@123"));
            admin.setRole(Role.ADMIN);
            admin.setCollegeName("SkillProof Central");
            admin.setDepartment("Verification & Governance");
            admin.setYearOfStudy("Staff");
            admin.setStudentId("ADMIN-001");
            admin.setActive(true);
            userRepository.save(admin);
        }
    }
}
