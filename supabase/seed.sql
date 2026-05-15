-- Seed teams + group-stage matches (run after migrations, e.g. `supabase db reset` or SQL editor)

SET search_path = public;

DO $$
DECLARE
  ns uuid := '11111111-1111-4111-8111-111111111111'::uuid;
BEGIN
  INSERT INTO teams (id, name, group_letter, flag, sort_order) VALUES
    (uuid_generate_v5(ns, 'team:Mexico'), 'Mexico', 'A', '🇲🇽', 1),
    (uuid_generate_v5(ns, 'team:Sydafrika'), 'Sydafrika', 'A', '🇿🇦', 2),
    (uuid_generate_v5(ns, 'team:Sydkorea'), 'Sydkorea', 'A', '🇰🇷', 3),
    (uuid_generate_v5(ns, 'team:Tjeckien'), 'Tjeckien', 'A', '🇨🇿', 4),
    (uuid_generate_v5(ns, 'team:Kanada'), 'Kanada', 'B', '🇨🇦', 1),
    (uuid_generate_v5(ns, 'team:Bosnien-Hercegovina'), 'Bosnien-Hercegovina', 'B', '🇧🇦', 2),
    (uuid_generate_v5(ns, 'team:Qatar'), 'Qatar', 'B', '🇶🇦', 3),
    (uuid_generate_v5(ns, 'team:Schweiz'), 'Schweiz', 'B', '🇨🇭', 4),
    (uuid_generate_v5(ns, 'team:Brasilien'), 'Brasilien', 'C', '🇧🇷', 1),
    (uuid_generate_v5(ns, 'team:Marocko'), 'Marocko', 'C', '🇲🇦', 2),
    (uuid_generate_v5(ns, 'team:Haiti'), 'Haiti', 'C', '🇭🇹', 3),
    (uuid_generate_v5(ns, 'team:Skottland'), 'Skottland', 'C', '🏴', 4),
    (uuid_generate_v5(ns, 'team:USA'), 'USA', 'D', '🇺🇸', 1),
    (uuid_generate_v5(ns, 'team:Paraguay'), 'Paraguay', 'D', '🇵🇾', 2),
    (uuid_generate_v5(ns, 'team:Australien'), 'Australien', 'D', '🇦🇺', 3),
    (uuid_generate_v5(ns, 'team:Turkiet'), 'Turkiet', 'D', '🇹🇷', 4),
    (uuid_generate_v5(ns, 'team:Tyskland'), 'Tyskland', 'E', '🇩🇪', 1),
    (uuid_generate_v5(ns, 'team:Curacao'), 'Curacao', 'E', '🇨🇼', 2),
    (uuid_generate_v5(ns, 'team:Elfenbenskusten'), 'Elfenbenskusten', 'E', '🇨🇮', 3),
    (uuid_generate_v5(ns, 'team:Ecuador'), 'Ecuador', 'E', '🇪🇨', 4),
    (uuid_generate_v5(ns, 'team:Nederländerna'), 'Nederländerna', 'F', '🇳🇱', 1),
    (uuid_generate_v5(ns, 'team:Japan'), 'Japan', 'F', '🇯🇵', 2),
    (uuid_generate_v5(ns, 'team:Sverige'), 'Sverige', 'F', '🇸🇪', 3),
    (uuid_generate_v5(ns, 'team:Tunisien'), 'Tunisien', 'F', '🇹🇳', 4),
    (uuid_generate_v5(ns, 'team:Belgien'), 'Belgien', 'G', '🇧🇪', 1),
    (uuid_generate_v5(ns, 'team:Egypten'), 'Egypten', 'G', '🇪🇬', 2),
    (uuid_generate_v5(ns, 'team:Iran'), 'Iran', 'G', '🇮🇷', 3),
    (uuid_generate_v5(ns, 'team:Nya Zeeland'), 'Nya Zeeland', 'G', '🇳🇿', 4),
    (uuid_generate_v5(ns, 'team:Spanien'), 'Spanien', 'H', '🇪🇸', 1),
    (uuid_generate_v5(ns, 'team:Kap Verde'), 'Kap Verde', 'H', '🇨🇻', 2),
    (uuid_generate_v5(ns, 'team:Saudiarabien'), 'Saudiarabien', 'H', '🇸🇦', 3),
    (uuid_generate_v5(ns, 'team:Uruguay'), 'Uruguay', 'H', '🇺🇾', 4),
    (uuid_generate_v5(ns, 'team:Frankrike'), 'Frankrike', 'I', '🇫🇷', 1),
    (uuid_generate_v5(ns, 'team:Senegal'), 'Senegal', 'I', '🇸🇳', 2),
    (uuid_generate_v5(ns, 'team:Irak'), 'Irak', 'I', '🇮🇶', 3),
    (uuid_generate_v5(ns, 'team:Norge'), 'Norge', 'I', '🇳🇴', 4),
    (uuid_generate_v5(ns, 'team:Argentina'), 'Argentina', 'J', '🇦🇷', 1),
    (uuid_generate_v5(ns, 'team:Algeriet'), 'Algeriet', 'J', '🇩🇿', 2),
    (uuid_generate_v5(ns, 'team:Österrike'), 'Österrike', 'J', '🇦🇹', 3),
    (uuid_generate_v5(ns, 'team:Jordanien'), 'Jordanien', 'J', '🇯🇴', 4),
    (uuid_generate_v5(ns, 'team:Portugal'), 'Portugal', 'K', '🇵🇹', 1),
    (uuid_generate_v5(ns, 'team:D.R Kongo'), 'D.R Kongo', 'K', '🇨🇩', 2),
    (uuid_generate_v5(ns, 'team:Uzbekistan'), 'Uzbekistan', 'K', '🇺🇿', 3),
    (uuid_generate_v5(ns, 'team:Colombia'), 'Colombia', 'K', '🇨🇴', 4),
    (uuid_generate_v5(ns, 'team:England'), 'England', 'L', '🏴', 1),
    (uuid_generate_v5(ns, 'team:Kroatien'), 'Kroatien', 'L', '🇭🇷', 2),
    (uuid_generate_v5(ns, 'team:Ghana'), 'Ghana', 'L', '🇬🇭', 3),
    (uuid_generate_v5(ns, 'team:Panama'), 'Panama', 'L', '🇵🇦', 4)
  ON CONFLICT (name) DO NOTHING;
END $$;

-- Matches: deterministic IDs from namespace + key
DO $$
DECLARE
  ns uuid := '11111111-1111-4111-8111-111111111111'::uuid;
  tid text[] := ARRAY[
    'Mexico','Sydafrika','Sydkorea','Tjeckien','Kanada','Bosnien-Hercegovina','Qatar','Schweiz',
    'Brasilien','Marocko','Haiti','Skottland','USA','Paraguay','Australien','Turkiet',
    'Tyskland','Curacao','Elfenbenskusten','Ecuador','Nederländerna','Japan','Sverige','Tunisien',
    'Belgien','Egypten','Iran','Nya Zeeland','Spanien','Kap Verde','Saudiarabien','Uruguay',
    'Frankrike','Senegal','Irak','Norge','Argentina','Algeriet','Österrike','Jordanien',
    'Portugal','D.R Kongo','Uzbekistan','Colombia','England','Kroatien','Ghana','Panama'
  ];
  r1 text[][] := ARRAY[
    ARRAY['Mexico','Sydafrika'],ARRAY['Sydkorea','Tjeckien'],ARRAY['Kanada','Bosnien-Hercegovina'],ARRAY['USA','Paraguay'],
    ARRAY['Qatar','Schweiz'],ARRAY['Brasilien','Marocko'],ARRAY['Haiti','Skottland'],ARRAY['Australien','Turkiet'],
    ARRAY['Tyskland','Curacao'],ARRAY['Nederländerna','Japan'],ARRAY['Elfenbenskusten','Ecuador'],ARRAY['Sverige','Tunisien'],
    ARRAY['Spanien','Kap Verde'],ARRAY['Belgien','Egypten'],ARRAY['Saudiarabien','Uruguay'],ARRAY['Iran','Nya Zeeland'],
    ARRAY['Frankrike','Senegal'],ARRAY['Irak','Norge'],ARRAY['Argentina','Algeriet'],ARRAY['Österrike','Jordanien'],
    ARRAY['Portugal','D.R Kongo'],ARRAY['England','Kroatien'],ARRAY['Ghana','Panama'],ARRAY['Uzbekistan','Colombia']
  ];
  r2 text[][] := ARRAY[
    ARRAY['Tjeckien','Sydafrika'],ARRAY['Schweiz','Bosnien-Hercegovina'],ARRAY['Kanada','Qatar'],ARRAY['Mexico','Sydkorea'],
    ARRAY['USA','Australien'],ARRAY['Skottland','Marocko'],ARRAY['Brasilien','Haiti'],ARRAY['Turkiet','Paraguay'],
    ARRAY['Nederländerna','Sverige'],ARRAY['Tyskland','Elfenbenskusten'],ARRAY['Ecuador','Curacao'],ARRAY['Tunisien','Japan'],
    ARRAY['Spanien','Saudiarabien'],ARRAY['Belgien','Iran'],ARRAY['Uruguay','Kap Verde'],ARRAY['Nya Zeeland','Egypten'],
    ARRAY['Argentina','Österrike'],ARRAY['Frankrike','Irak'],ARRAY['Norge','Senegal'],ARRAY['Jordanien','Algeriet'],
    ARRAY['Portugal','Uzbekistan'],ARRAY['England','Ghana'],ARRAY['Panama','Kroatien'],ARRAY['Colombia','D.R Kongo']
  ];
  r3 text[][] := ARRAY[
    ARRAY['Schweiz','Kanada'],ARRAY['Bosnien-Hercegovina','Qatar'],ARRAY['Skottland','Brasilien'],ARRAY['Marocko','Haiti'],
    ARRAY['Tjeckien','Mexico'],ARRAY['Sydafrika','Sydkorea'],ARRAY['Curacao','Elfenbenskusten'],ARRAY['Ecuador','Tyskland'],
    ARRAY['Japan','Sverige'],ARRAY['Tunisien','Nederländerna'],ARRAY['Turkiet','USA'],ARRAY['Paraguay','Australien'],
    ARRAY['Norge','Frankrike'],ARRAY['Senegal','Irak'],ARRAY['Kap Verde','Saudiarabien'],ARRAY['Uruguay','Spanien'],
    ARRAY['Egypten','Iran'],ARRAY['Nya Zeeland','Belgien'],ARRAY['Panama','England'],ARRAY['Kroatien','Ghana'],
    ARRAY['Colombia','Portugal'],ARRAY['D.R Kongo','Uzbekistan'],ARRAY['Algeriet','Österrike'],ARRAY['Jordanien','Argentina']
  ];
  i int;
  h uuid;
  a uuid;
  mk text;
BEGIN
  FOR i IN 1..array_length(r1,1) LOOP
    SELECT id INTO h FROM teams WHERE name = r1[i][1];
    SELECT id INTO a FROM teams WHERE name = r1[i][2];
    mk := 'm:r1:' || i::text;
    INSERT INTO matches (id, round, match_order, home_team_id, away_team_id)
    VALUES (uuid_generate_v5(ns, mk), 1, i, h, a)
    ON CONFLICT (round, match_order) DO NOTHING;
  END LOOP;
  FOR i IN 1..array_length(r2,1) LOOP
    SELECT id INTO h FROM teams WHERE name = r2[i][1];
    SELECT id INTO a FROM teams WHERE name = r2[i][2];
    mk := 'm:r2:' || i::text;
    INSERT INTO matches (id, round, match_order, home_team_id, away_team_id)
    VALUES (uuid_generate_v5(ns, mk), 2, i, h, a)
    ON CONFLICT (round, match_order) DO NOTHING;
  END LOOP;
  FOR i IN 1..array_length(r3,1) LOOP
    SELECT id INTO h FROM teams WHERE name = r3[i][1];
    SELECT id INTO a FROM teams WHERE name = r3[i][2];
    mk := 'm:r3:' || i::text;
    INSERT INTO matches (id, round, match_order, home_team_id, away_team_id)
    VALUES (uuid_generate_v5(ns, mk), 3, i, h, a)
    ON CONFLICT (round, match_order) DO NOTHING;
  END LOOP;
END $$;
