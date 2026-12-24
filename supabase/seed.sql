-- Optional sample data for PassDown. All of it is made up.
--
-- Sign in to the app once BEFORE running this file: the sample club needs an owner.
-- It is given to the first account that signed in.
-- Running the file again does nothing if the sample club is already there.
do $seed$
declare
  v_user uuid;
  v_club uuid;
begin
  select id into v_user from auth.users order by created_at limit 1;
  if v_user is null then
    raise exception 'No account yet. Sign in to PassDown once, then load the sample data again.';
  end if;

  if exists (
    select 1 from public.clubs
    where created_by = v_user and name = 'Riverside Debate Society (sample)'
  ) then
    raise notice 'The sample club is already there. Nothing to do.';
    return;
  end if;

  -- A trigger adds the creator to club_members as the owner.
  insert into public.clubs (name, school, created_by)
  values ('Riverside Debate Society (sample)', 'Riverside College', v_user)
  returning id into v_club;

  insert into public.gap_questions (club_id, topic, question, answer, status) values
    (v_club, 'advisor', 'Who is your faculty advisor, and where is their office?',
     'Dr. Jordan Lee, Humanities Building, Room 310.', 'answered'),
    (v_club, 'budget', 'How much did the club spend on the October Halloween Social?',
     '$425 in total: $340 on pizza from Tony''s Pizzeria and $85 on decorations from Party City.', 'answered'),
    (v_club, 'accounts', 'Who will hold the club''s Instagram and Gmail accounts next year?',
     null, 'open');

  insert into public.guides (club_id, content_md) values (v_club, $guide$# Handover Guide: Riverside Debate Society (sample)

## 1. Club overview
- The club has 32 members and wants to grow to 45. [Meeting_Notes_Fall_2026.docx]
- It meets every Tuesday at 7pm in Room 214 of the Humanities Building. [Meeting_Notes_Fall_2026.docx]

## 2. Key contacts
- Faculty advisor: Dr. Jordan Lee, Humanities Building, Room 310. [Leader's answer]
- Partner clubs: Model UN and Law Society. [Events_Calendar.pdf]

## 3. Budget
- Halloween Social: $425 (pizza $340 + decorations $85). [Budget_2026.xlsx]
- Purchases over $50 need a Student Life Office approval form first. [Meeting_Notes_Fall_2026.docx]

## 4. Yearly calendar
- August: Student Government budget request, due August 30. [Events_Calendar.pdf]
- October: Halloween Social. [Events_Calendar.pdf]
- November: Fall Tournament, second Saturday. [Events_Calendar.pdf]

## 5. What worked / what didn't
- The Halloween Social had about 60 people, but the pizza ran out. Order 25 pies next time. [Meeting_Notes_Fall_2026.docx]

## 6. Accounts and tools
- Instagram, a shared Google Drive folder and the club Gmail. [Meeting_Notes_Fall_2026.docx]

## 7. Open items for the new president
- Book the Spring Gala venue by December 15. [Events_Calendar.pdf]
$guide$);
end
$seed$;
