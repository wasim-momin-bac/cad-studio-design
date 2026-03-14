insert into public.materials (name, density, tensile_strength, thermal_conductivity, cost_per_kg)
values
  ('Steel AISI 1020', 7870, 420, 51.9, 0.95),
  ('Aluminum 6061-T6', 2700, 310, 167, 2.40),
  ('ABS', 1040, 45, 0.18, 1.70)
on conflict (name) do nothing;

-- Replace with a valid auth user id in your environment.
-- insert into public.users (id, email, full_name) values ('00000000-0000-0000-0000-000000000000', 'demo@cad.local', 'Demo Engineer');
