export const internshipProgrammes=[
  {
    slug:'python-programming',
    code:'PY',
    name:'Python Programming',
    title:'Virtual Python Internship for Students | DInterns',
    heading:'Python Programming Internship',
    description:'Apply for a one-month virtual Python internship. Practise scripting, data processing and testing through projects. Applications are free.',
    project:'Expense tracker with CSV reports',
    projectDescription:'Build a command-line tool that records expenses, validates entries and exports monthly totals by category. Include a README with setup instructions and tests for invalid entries.',
    skills:'Python functions, file handling, input validation and automated tests.',
    preparation:'Know how to run a Python script and use variables, loops and functions.',
  },
  {
    slug:'frontend-development',
    code:'FD',
    name:'Frontend Development',
    title:'Virtual Frontend Development Internship | DInterns',
    heading:'Frontend Development Internship',
    description:'Apply for a one-month virtual frontend internship. Practise responsive design, JavaScript and accessibility through projects. Applications are free.',
    project:'Responsive campus events board',
    projectDescription:'Build a page that loads sample campus events and lets visitors filter by category. Make the controls work with a keyboard and show clear loading, empty and error states.',
    skills:'Semantic HTML, responsive CSS, JavaScript, API requests and keyboard accessibility.',
    preparation:'Know the basics of HTML, CSS and JavaScript and be able to run a page locally.',
  },
  {
    slug:'ai-engineering',
    code:'AE',
    name:'AI Engineering',
    title:'Virtual AI Engineering Internship for Students | DInterns',
    heading:'AI Engineering Internship',
    description:'Apply for a one-month virtual AI engineering internship. Practise data preparation, model evaluation and documenting results. Applications are free.',
    project:'Compare two models on a public dataset',
    projectDescription:'Use a public dataset to build a baseline classifier, then compare it with a second approach using the same test split. Explain the evaluation metric, show example errors and document the limits of your results.',
    skills:'Data preparation, train/test splits, baseline models and evaluation metrics.',
    preparation:'Know basic Python and be comfortable working with a simple dataset.',
  },
] as const;

export type InternshipProgramme=(typeof internshipProgrammes)[number];
export const internshipProgrammePath=(programme:InternshipProgramme)=>`/internships/${programme.slug}`;

export const internshipProgrammeDetails=[
  ['Who can apply?','Students can apply online through a DInterns account. The preparation listed above helps you get started with the sample project.'],
  ['Duration and fees','The internship runs remotely for one calendar month from approval. Applications and task submissions are free. After task approval, you can unlock and download your certificate for ₹99 before any eligible promo discount.'],
] as const;
