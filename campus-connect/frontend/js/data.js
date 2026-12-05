/* CAMPUS CONNECT - sample data. Later, the backend (MongoDB) will replace this file. */
const DATA = {
  user: { name: "Aarav Sharma", course: "B.Tech CSE", semester: 5 },
  announcements: [
    { title: "Mid-semester exams start 2 December", date: "Today", type: "Exams", icon: "fa-pen-to-square" },
    { title: "Library open until 10 PM during exam week", date: "Yesterday", type: "Library", icon: "fa-book-open" },
    { title: "Tech Fest 'Nexus' registrations are open", date: "2 days ago", type: "Events", icon: "fa-bullhorn" },
    { title: "Scholarship form deadline extended to 30 Nov", date: "3 days ago", type: "Notice", icon: "fa-award" }
  ],
  assignments: [
    { title: "DBMS: ER Diagram for Library System", subject: "DBMS", due: "Due tomorrow", status: "Pending" },
    { title: "Operating Systems: Scheduling Report", subject: "OS", due: "Due in 3 days", status: "In progress" },
    { title: "Web Tech: Portfolio Website", subject: "Web Tech", due: "Due in 5 days", status: "In progress" },
    { title: "Maths: Unit 4 Problem Set", subject: "Maths", due: "Submitted", status: "Done" }
  ],
  notes: [
    { title: "Normalization: 1NF to BCNF", subject: "DBMS", sem: 5, by: "Priya Mehta", likes: 128, downloads: 342, type: "PDF" },
    { title: "Process Scheduling Cheat Sheet", subject: "OS", sem: 5, by: "Rohan Verma", likes: 96, downloads: 281, type: "DOCX" },
    { title: "Data Structures: Trees Explained", subject: "DSA", sem: 3, by: "Sneha Iyer", likes: 214, downloads: 590, type: "PDF" },
    { title: "Engineering Maths: Laplace Transform", subject: "Maths", sem: 4, by: "Kabir Singh", likes: 77, downloads: 160, type: "Image" }
  ],
  products: [
    { name: "Operating System Concepts (10th Ed.)", cat: "Books", price: 549, old: 799, icon: "fa-book", color: "linear-gradient(135deg,#4c2ba8,#7c3aed)" },
    { name: "Premium Lab Record Combo", cat: "Stationery", price: 249, old: 320, icon: "fa-pen-ruler", color: "linear-gradient(135deg,#0f1b4c,#3b5bdb)" },
    { name: "Laptop Backpack (20L)", cat: "College Accessories", price: 899, old: 1299, icon: "fa-bag-shopping", color: "linear-gradient(135deg,#6d28d9,#c084fc)" },
    { name: "Arduino Starter Project Kit", cat: "Project Materials", price: 1199, old: 1599, icon: "fa-microchip", color: "linear-gradient(135deg,#1e3a8a,#6366f1)" }
  ],
  posts: [
    { name: "Priya Mehta", text: "Just uploaded my complete DBMS notes with solved previous-year questions. Hope it helps for midterms!", likes: 48, comments: 12, time: "1h ago" },
    { name: "Rohan Verma", text: "Looking for teammates for the Tech Fest hackathon. Need one frontend and one ML person.", likes: 31, comments: 19, time: "3h ago" },
    { name: "Sneha Iyer", text: "Our study group meets in the library at 5 PM today to revise Data Structures. Join us!", likes: 64, comments: 8, time: "5h ago" }
  ]
};