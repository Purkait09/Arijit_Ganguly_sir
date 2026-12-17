-- Starter FAQs, written only from facts already confirmed by the owner: the programmes and
-- subjects, the NEET batch, college tuition, the address, the phone/WhatsApp number and how
-- enquiries work. Fees, timings, boards and results are not stated; those answers say
-- "shared on enquiry". Inserted only when no FAQs exist, so edits made in Admin → FAQs are
-- never overwritten.
--
-- faqs has FORCE ROW LEVEL SECURITY and its policies apply only to app_server, so the owner lifts
-- FORCE for this one insert and restores it before the migration's transaction commits.

alter table faqs no force row level security;

insert into faqs (question, answer, sort_order, published, show_on_home)
select q, a, o, true, h
from (values
  (1, true,
   'Which classes and subjects are taught?',
   'Classes VI–X: Physics, Chemistry, Biology, Mathematics and Computer.
Classes XI–XII: Biology and Computer.
There is also a dedicated NEET batch focused on Biology, and undergraduate tuition for B.Tech., B.Sc., BCA and Computer Science students.'),
  (2, true,
   'Is there a separate batch for NEET?',
   'Yes. NEET preparation has its own batch, with the teaching centred on Biology. When you enquire, please share the student’s current class and the year they plan to appear for NEET.'),
  (3, true,
   'Do you teach college students?',
   'Yes. Undergraduate tuition is available for B.Tech., B.Sc., BCA and Computer Science students. The exact subjects and semester coverage for each degree are discussed on enquiry.'),
  (4, true,
   'Where are the classes held?',
   '10/12 R.K.P. Deb Road, beside the Military Gate fruit vendor, May Dibas Pally, Dakshineswar, South Dumdum, West Bengal.'),
  (5, true,
   'What are the fees and batch timings?',
   'Fees, batch timings and availability depend on the class, subject and batch, so they are shared when you enquire.'),
  (6, true,
   'How do I enquire, and does an enquiry reserve a place?',
   'Call or WhatsApp +91 85838 28715 with the student’s class or course and the subject. Sending an enquiry does not reserve a place in a batch; admission is confirmed directly with Arijit Ganguly.'),
  (7, false,
   'Who teaches the classes?',
   'Arijit Ganguly, who has 24 years of teaching experience. He holds an M.Sc., a B.Ed. from BSAEU (formerly WBUTTEPA) and a postgraduate diploma in Software Engineering from Jadavpur University, and has worked as a Research Assistant at NICED (ICMR), Kolkata.')
) as v(o, h, q, a)
where not exists (select 1 from faqs);

alter table faqs force row level security;
