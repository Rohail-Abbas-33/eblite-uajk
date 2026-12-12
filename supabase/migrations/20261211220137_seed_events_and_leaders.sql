/*
# Seed flagship cricket event, 14 pending events, leadership hierarchy

1. Data Seeded
- `events`: 1 flagship live event — Departmental Cricket Tournament, 14–16 December 2026,
  9:30 AM, Chella Ground UAJK (status 'live', is_flagship true) + 14 pre-loaded events
  with status 'pending' (workshops, biomedical expo, circuit battle, seminar, etc.).
  Rows are keyed by stable titles; re-running is safe via ON CONFLICT on a unique
  index over lower(title).
- `leader_members`: Faculty Supervisor placeholder + Main Core-Body (2024) +
  Junior Core (2025 & 2026) placeholder rows with "Photo Coming Soon" avatars.

2. Security
- No policy changes; seeded rows inherit existing RLS (SELECT for authenticated).

3. Important Notes
- No user data is touched; registration counts start at zero.
*/

CREATE UNIQUE INDEX IF NOT EXISTS idx_events_title_unique ON events (lower(title));

INSERT INTO events (title, description, category, status, event_date, event_time, venue, is_flagship) VALUES
('Departmental Cricket Tournament',
 'The flagship joint EE vs BMET cricket tournament. Three days of inter-session matches, food stalls and a closing prize ceremony. Register once and show your QR Entry Pass at the gate.',
 'sports', 'live', '2026-12-14', '09:30', 'Chella Ground, UAJK', true)
ON CONFLICT (lower(title)) DO NOTHING;

INSERT INTO events (title, description, category, status, event_date, event_time, venue, is_flagship) VALUES
('Arduino & Embedded Systems Workshop', 'Hands-on microcontroller programming session for beginners. Bring your own laptop.', 'workshop', 'pending', '2026-12-20', '10:00', 'EE Lab 1, UAJK', false),
('Biomedical Equipment Expo 2027', 'Live demonstration of diagnostic and therapeutic equipment with industry partners.', 'expo', 'pending', '2027-01-10', '09:00', 'Main Auditorium, UAJK', false),
('Circuit Design Battle', 'Head-to-head speed circuit building competition. Teams of two, prizes for top three.', 'competition', 'pending', '2027-01-18', '11:00', 'Electronics Lab, UAJK', false),
('Career Counseling Seminar', 'Alumni and faculty discuss career paths in power, telecom and biomedical industries.', 'seminar', 'pending', '2027-01-25', '14:00', 'Seminar Hall, UAJK', false),
('PCB Design Bootcamp', 'Two-day intensive on schematic capture, layout and fabrication basics.', 'workshop', 'pending', '2027-02-01', '10:00', 'EE Lab 2, UAJK', false),
('Medical Imaging Awareness Session', 'Understanding X-ray, MRI and ultrasound systems for engineering students.', 'seminar', 'pending', '2027-02-08', '12:00', 'BMET Classroom, UAJK', false),
('Inter-University Robotics Meetup', 'Joint meetup with robotics societies from across Azad Kashmir.', 'meetup', 'pending', '2027-02-15', '15:00', 'Chella Ground, UAJK', false),
('Line Follower Robot Competition', 'Build and race autonomous line-following robots on the official track.', 'competition', 'pending', '2027-02-22', '10:00', 'Sports Hall, UAJK', false),
('Signal Processing Workshop', 'MATLAB and Python based DSP fundamentals with practical examples.', 'workshop', 'pending', '2027-03-01', '10:00', 'Computer Lab, UAJK', false),
('Prosthetics & Rehabilitation Tech Talk', 'Guest lecture on modern prosthetic limb design and rehabilitation devices.', 'seminar', 'pending', '2027-03-08', '13:00', 'Main Auditorium, UAJK', false),
('Poster Design Competition', 'Design the official poster for the annual society gala. Open theme.', 'competition', 'pending', '2027-03-15', '11:00', 'Online', false),
('Annual Society Gala Night', 'Formal dinner, awards and the unveiling of the new leadership body.', 'social', 'pending', '2027-03-25', '18:30', 'Guest House, UAJK', false),
('Final Exams Guidance Session', 'Senior students share preparation strategies for the spring finals.', 'seminar', 'pending', '2027-04-05', '12:00', 'Seminar Hall, UAJK', false),
('Election Week: New Core Body', 'Nomination, campaigning and voting for the 2027-28 leadership team.', 'social', 'pending', '2027-04-12', '09:00', 'EE & BMET Departments, UAJK', false)
ON CONFLICT (lower(title)) DO NOTHING;

INSERT INTO leader_members (full_name, role_title, department, tier, sort_order) VALUES
('Faculty Supervisor', 'Faculty Supervisor', NULL, 'supervisor', 0),
('President', 'President', NULL, 'core_2024', 0),
('Vice President', 'Vice President', NULL, 'core_2024', 1),
('General Secretary', 'General Secretary', NULL, 'core_2024', 2),
('Joint Secretary', 'Joint Secretary', NULL, 'core_2024', 3),
('Treasurer', 'Treasurer', NULL, 'core_2024', 4),
('Media Head', 'Media Head', NULL, 'core_2024', 5),
('Event Coordinator', 'Event Coordinator', NULL, 'core_2024', 6),
('Junior Core Member', 'Junior Core (2025)', NULL, 'junior_2025', 0),
('Junior Core Member', 'Junior Core (2025)', NULL, 'junior_2025', 1),
('Junior Core Member', 'Junior Core (2025)', NULL, 'junior_2025', 2),
('Junior Core Member', 'Junior Core (2026)', NULL, 'junior_2026', 0),
('Junior Core Member', 'Junior Core (2026)', NULL, 'junior_2026', 1),
('Junior Core Member', 'Junior Core (2026)', NULL, 'junior_2026', 2)
ON CONFLICT DO NOTHING;
