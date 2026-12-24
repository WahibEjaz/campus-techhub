// Sample data for the demo. The people, courses and projects are invented.
import { compare, fingerprint, pack } from '../lib/similarity'
import { DAY } from '../lib/format'

export const DEMO_USERS = { student: 's1', teacher: 't1', admin: 'a1' }

const person = (name, role, more) => ({ name, role, status: 'active', department: 'Information Technology', ...more })

const USERS = {
  s1: person('Hamza Tariq', 'student', { reg: 'BSIT-F23-014', semester: 7, about: 'I build web apps and I am learning to design them properly.', skills: { React: 3, JavaScript: 3, Firebase: 2, 'UI design': 1 } }),
  s2: person('Ayesha Noor', 'student', { reg: 'BSIT-F23-021', semester: 7, about: 'Machine learning, mostly with images.', skills: { Python: 4, 'Machine learning': 3, SQL: 2 } }),
  s3: person('Bilal Raza', 'student', { reg: 'BSIT-F24-008', semester: 5, about: 'Android apps in Kotlin.', skills: { Kotlin: 3, Java: 3, Firebase: 3 } }),
  s4: person('Mahnoor Khalid', 'student', { reg: 'BSIT-F24-033', semester: 5, about: 'Design first, then code.', skills: { 'UI design': 4, Figma: 4, React: 2 } }),
  s5: person('Usman Javed', 'student', { reg: 'BSIT-F25-002', semester: 3, about: '', skills: { Java: 2, SQL: 2 } }),
  s6: person('Zara Sheikh', 'student', { reg: 'BSIT-F25-019', semester: 3, about: 'I like databases more than I expected.', skills: { SQL: 3, PHP: 2 } }),
  s7: person('Danish Iqbal', 'student', { reg: 'BSIT-F23-040', semester: 7, about: '', skills: { Networking: 3, Python: 2 } }),
  t1: person('Sana Malik', 'teacher', { about: 'Web engineering and final year projects.' }),
  t2: person('Kamran Yousaf', 'teacher', { about: 'Databases and mobile development.' }),
  t3: person('Nida Farooq', 'teacher', { status: 'pending', about: '' }),
  a1: person('Imran Qureshi', 'admin', { about: 'Keeps the portal running.' }),
}

const IRRIGATION = `Small farms near Lahore water their fields by the clock, not by need. Our system places three soil moisture sensors in a field and reads them every ten minutes. When the average falls below the limit for that crop, the controller opens the valve and closes it again once the soil is wet enough. The farmer sees the last seven days on one page and can open or close the valve by hand. In a four week test on a tomato bed the pump ran for less time than the neighbour's, who used a timer. The main problem was the power supply, so the controller now sleeps between two readings.`
const ATTENDANCE = `Taking attendance by calling names uses about seven minutes of every lecture. This project uses a camera at the classroom door to recognise registered students and mark them present. Each student uploads five photos at registration, and the system stores a face embedding and never the photo itself. During the lecture the camera compares every face it sees with the embeddings of the enrolled students and marks a match above the threshold. The teacher gets a list to correct before it is saved. We measured the result with thirty volunteers in two rooms, and most mistakes came from low light and from students who wore a mask. The teacher can always change an entry by hand.`
const ATTENDANCE_COPY = `Our smart classroom project saves time in class. This project uses a camera at the classroom door to recognise registered students and mark them present. Each student uploads five photos at registration, and the system stores a face embedding and never the photo itself. During the lecture the camera compares every face it sees with the embeddings of the enrolled students and marks a match above the threshold. We also added a second page where parents can read the attendance of the last week and get a message when their child was absent for two days in a row.`

const PROJECTS = [
  ['p1', 's1', 'c1', 'Bus tracker for the campus shuttle', 'Students see where the shuttle is and how long it needs to reach their stop.', ['React', 'Maps'], 34, 'approved', 'A', 'The map works well on a phone. Next time write down how you measured the arrival times.',
    `The campus shuttle has no fixed times, so students wait at the stop without knowing if the bus has already left. The driver's phone sends its position every fifteen seconds. The web app draws the bus on a map and estimates when it will reach each stop from the average speed on that road. Students can mark a favourite stop and get a message three minutes before the bus arrives. We compared the estimate with the real arrival time on twenty trips and it was usually less than two minutes off.`],
  ['p2', 's1', 'c2', 'Library seat finder', 'Shows free seats on each floor before you walk there.', ['React', 'Firebase'], 6, 'submitted', null, null,
    `During exam weeks the library is full by ten in the morning, and students walk through three floors to find a seat. Every table has a printed code. When you sit down you scan it and the seat turns red on the floor plan, and it turns green again after two hours or when you scan it a second time. The plan works without an account, but only students with a university email can take a seat. The librarian has a page with the use of each floor by hour, which can help to plan the opening times.`],
  ['p3', 's1', 'c3', 'Recipe planner for hostel kitchens', 'Plans a week of meals for a shared kitchen and writes the shopping list.', ['Design'], 12, 'changes', null, 'Good idea and a clear report. Add the test results you mention on the last page, then send it again.',
    `Six students who share one kitchen buy the same things twice and throw food away. In our planner everybody picks the meals they want for the week and says how many people will eat. The app puts the ingredients together, removes what is already in the kitchen and splits the cost. We interviewed eleven students in two hostels before drawing the first screen, and changed the design twice after they tried a paper version.`],
  ['p4', 's2', 'c1', 'Face recognition attendance', 'A camera at the door marks registered students present.', ['Python', 'Machine learning'], 210, 'approved', 'A+', 'Careful work, and an honest section about the mistakes.', ATTENDANCE],
  ['p5', 's7', 'c1', 'Smart classroom attendance', 'Attendance by camera, with a page for parents.', ['Python'], 2, 'submitted', null, null, ATTENDANCE_COPY],
  ['p6', 's3', 'c2', 'Watering fields by soil moisture', 'Opens the valve when the soil is dry, and shows the farmer the last week.', ['Kotlin', 'Sensors'], 96, 'approved', 'B+', 'Solid build. The test was short, so be careful with the conclusion.', IRRIGATION],
  ['p7', 's4', 'c3', 'Sign language flash cards', 'Learn the alphabet of Pakistan Sign Language with short clips.', ['Figma', 'UI design'], 60, 'approved', 'A', 'The best use of colour and spacing this semester.',
    `Families of deaf children often want to learn to sign but only find long videos. The cards show one sign at a time as a clip of two seconds that repeats until you turn the card. A card you did not know comes back sooner than one you did. We worked with two teachers of a school for deaf children, who recorded the clips and told us which signs beginners mix up. The app keeps your progress on the phone and works without the internet.`],
  ['p8', 's5', 'c4', 'Stock book for a corner shop', 'Counts what comes in and goes out, and warns before something runs out.', ['Java', 'SQL'], 45, 'approved', 'B', 'Works. The code repeats itself in the report screens.',
    `A shop owner in our street writes his stock in a notebook and counts everything again at the end of the month. The program has one screen for goods that arrive and one for goods that are sold. Every item has a lowest amount, and the list turns yellow when it is reached. A report shows what sold best in the last thirty days. All data is stored in a small database on the shop's own computer because the connection there is slow.`],
  ['p9', 's6', 'c4', 'Blood donor register', 'Finds donors with the right group near a hospital.', ['PHP', 'SQL'], 4, 'submitted', null, null,
    `When a patient needs blood, relatives ask in many groups at once and lose time. The register stores donors with their blood group, area and the date of the last donation. A hospital account can search for a group within a distance and sees only donors who may give again. The donor's number stays hidden until the donor accepts the request in a message. We wrote the search as one query with an index on the group and the area, and it stays fast with ten thousand sample donors.`],
  ['p10', 's4', 'c2', 'Lost and found board', 'Post what you lost or found on campus, with a photo.', ['React', 'Firebase'], 80, 'approved', 'A', 'Simple and finished. Students are already using it.',
    `Lost things on campus end up in a drawer at the reception, and most owners never ask there. On the board you post a photo, a place and a day. The app compares new posts with open ones by category and date and suggests possible matches. To prevent false claims the finder keeps one detail secret, and the owner has to name it. In the first month forty posts were made and a bit more than a third of the things went back to their owner.`],
  ['p11', 's2', 'c2', 'Exam timetable clash checker', 'Reads the timetable and finds students with two exams at once.', ['Python', 'SQL'], 130, 'approved', 'A', 'Useful for the department. Well tested.',
    `Every semester some students find two exams in the same slot after the timetable is printed. The checker reads the enrolment list and the draft timetable, and lists each clash with the names of the courses and the number of students. It then tries to move the smaller exam to a slot where nobody has another one. With last year's lists it found nineteen clashes and solved seventeen of them without help.`],
  ['p12', 's3', 'c1', 'Voice notes to lecture summary', 'A topic idea: short summaries from recorded lectures.', ['Kotlin'], 1, 'topic', null, null, ''],
]

const COURSES = {
  c1: { code: 'IT-401', name: 'Final year project', semester: 7, teacher: 't1', days: 21, brief: 'Upload the report as a PDF or Word file. It needs the problem, your solution, how you tested it and what you would change.' },
  c2: { code: 'IT-305', name: 'Web engineering', semester: 5, teacher: 't1', days: 9, brief: 'A working web app with a short report. Put the link on the first page.' },
  c3: { code: 'IT-218', name: 'Human computer interaction', semester: 5, teacher: 't2', days: 4, brief: 'The report has to show at least one test with real people.' },
  c4: { code: 'IT-204', name: 'Database systems', semester: 3, teacher: 't2', days: 15, brief: 'Include the ER diagram and three queries you are proud of.' },
}

const asFile = text => `data:text/plain;base64,${btoa(String.fromCharCode(...new TextEncoder().encode(text)))}`

export function sampleData() {
  const now = Date.now()
  const tree = {
    settings: { threshold: 40 },
    users: {}, contacts: {}, courses: {}, projects: {}, reviews: {}, checks: {}, flags: {}, texts: {}, files: {}, prints: {},
    help: {
      h1: { title: 'Firebase rules let everyone read my data', body: 'My rules are still in test mode and I do not understand how to limit reading to the owner. The data is at orders/<user id>/<order id>.', topic: 'Firebase', by: 's5', at: now - 5 * 3600000, status: 'open' },
      h2: { title: 'How do I test an app with real people?', body: 'We have a design but no users yet. How many people do we need, and what do I ask them?', topic: 'UI design', by: 's1', at: now - 2 * DAY, status: 'solved', best: 'r1' },
      h3: { title: 'Join returns every row twice', body: 'I join orders with order_items and with payments. As soon as an order has two payments, every item is there twice.', topic: 'SQL', by: 's6', at: now - 3 * DAY, status: 'open' },
    },
    answers: {
      h1: { r3: { by: 's3', text: 'Put the rule on orders/$uid and compare $uid with auth.uid. Test mode also ends after 30 days, so do it now.', at: now - 3 * 3600000 } },
      h2: { r1: { by: 's4', text: 'Five people are enough for a first round. Give them a task, stay quiet and write down where they stop. Do not ask if they like it.', at: now - 2 * DAY + 7200000 } },
      h3: { r2: { by: 's2', text: 'Sum the payments in a subquery first, so there is one row for each order, and join that.', at: now - 2 * DAY } },
    },
    notices: {
      s1: {
        n1: { text: 'Kamran Yousaf asked for changes in "Recipe planner for hostel kitchens".', link: '/project/p3', by: 't2', at: now - 9 * DAY },
        n2: { text: 'Mahnoor Khalid answered your question.', link: '/help/h2', by: 's4', at: now - 2 * DAY + 7200000 },
      },
      t1: { n3: { text: 'Danish Iqbal sent in "Smart classroom attendance".', link: '/project/p5', by: 's7', at: now - 2 * DAY } },
      a1: { n4: { text: '"Smart classroom attendance" looks like an earlier project.', link: '/admin/integrity', by: 's7', at: now - 2 * DAY } },
    },
  }

  Object.entries(USERS).forEach(([id, user], i) => {
    tree.users[id] = { ...user, joined: now - (300 - i * 9) * DAY }
    tree.contacts[id] = { email: `${user.name.toLowerCase().replace(' ', '.')}@example.edu` }
  })
  for (const [id, { days, ...course }] of Object.entries(COURSES)) tree.courses[id] = { ...course, deadline: new Date(now + days * DAY).setHours(23, 59, 0, 0) }

  // Oldest first, so each project is compared with the ones that were there before it
  for (const [id, owner, course, title, summary, tags, days, status, grade, feedback, body] of [...PROJECTS].sort((a, b) => b[6] - a[6])) {
    const submitted = now - days * DAY
    const text = body && `${title}\n\n${body}`
    tree.projects[id] = {
      title, summary, tags, course, owner, status, submitted, created: submitted, version: 1, semester: USERS[owner].semester,
      ...(body && { file: { name: `${title.toLowerCase().replaceAll(' ', '-')}.txt`, size: text.length } }),
    }
    if (grade || feedback) tree.reviews[id] = { ...(grade && { grade }), feedback, by: COURSES[course].teacher, at: submitted + 3 * DAY }
    if (!body) continue
    const prints = fingerprint(text)
    tree.checks[id] = { ...compare(prints, tree.prints), at: submitted, by: owner, version: 1 }
    tree.prints[id] = pack(prints)
    tree.texts[id] = text
    tree.files[id] = { data: asFile(text) }
  }
  return tree
}
