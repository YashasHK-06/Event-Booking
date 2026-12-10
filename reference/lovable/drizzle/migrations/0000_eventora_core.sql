CREATE TYPE public.app_role AS ENUM ('admin','customer');
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.handle_new_user_role() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'customer') ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created_role AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_role();

CREATE TABLE public.venues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  city text NOT NULL,
  address text NOT NULL DEFAULT '',
  capacity integer NOT NULL DEFAULT 0 CHECK (capacity >= 0),
  is_stadium boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX venues_city_idx ON public.venues (city);
GRANT SELECT ON public.venues TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.venues TO authenticated;
GRANT ALL ON public.venues TO service_role;
ALTER TABLE public.venues ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads venues" ON public.venues FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins insert venues" ON public.venues FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Admins update venues" ON public.venues FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Admins delete venues" ON public.venues FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));

CREATE TABLE public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code ~ '^[A-Z0-9][A-Z0-9-]{2,31}$'),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  category text NOT NULL,
  city text NOT NULL,
  venue_id uuid REFERENCES public.venues(id) ON DELETE SET NULL,
  starts_at timestamptz NOT NULL,
  price_minor integer NOT NULL CHECK (price_minor >= 0),
  currency text NOT NULL DEFAULT 'INR',
  total_seats integer NOT NULL CHECK (total_seats >= 0),
  available_seats integer NOT NULL CHECK (available_seats >= 0),
  image_url text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published')),
  is_demo boolean NOT NULL DEFAULT false,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (available_seats <= total_seats)
);
CREATE INDEX events_starts_at_idx ON public.events (status, starts_at);
CREATE INDEX events_city_idx ON public.events (city);
CREATE INDEX events_venue_idx ON public.events (venue_id);
GRANT SELECT ON public.events TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.events TO authenticated;
GRANT ALL ON public.events TO service_role;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anon reads published events" ON public.events FOR SELECT TO anon USING (status = 'published');
CREATE POLICY "Auth reads published or admin" ON public.events FOR SELECT TO authenticated USING (status = 'published' OR (select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Admins insert events" ON public.events FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Admins update events" ON public.events FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Admins delete events" ON public.events FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));

CREATE TABLE public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE RESTRICT,
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_price_minor integer NOT NULL,
  total_minor integer NOT NULL,
  currency text NOT NULL DEFAULT 'INR',
  status text NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed','cancelled')),
  ticket_ref text NOT NULL UNIQUE DEFAULT upper(substr(replace(gen_random_uuid()::text,'-',''),1,10)),
  created_at timestamptz NOT NULL DEFAULT now(),
  cancelled_at timestamptz
);
CREATE INDEX bookings_user_idx ON public.bookings (user_id, created_at DESC);
CREATE INDEX bookings_event_idx ON public.bookings (event_id);
GRANT SELECT ON public.bookings TO authenticated;
GRANT ALL ON public.bookings TO service_role;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner or admin reads bookings" ON public.bookings FOR SELECT TO authenticated USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));

CREATE OR REPLACE FUNCTION public.book_event(_event_id uuid, _quantity integer)
RETURNS public.bookings LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE ev public.events; b public.bookings; uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'AUTH_REQUIRED'; END IF;
  IF _quantity IS NULL OR _quantity < 1 THEN RAISE EXCEPTION 'INVALID_QUANTITY'; END IF;
  SELECT * INTO ev FROM public.events WHERE id = _event_id FOR UPDATE;
  IF NOT FOUND OR ev.status <> 'published' THEN RAISE EXCEPTION 'EVENT_NOT_FOUND'; END IF;
  IF ev.starts_at <= now() THEN RAISE EXCEPTION 'EVENT_PAST'; END IF;
  IF _quantity > ev.available_seats THEN RAISE EXCEPTION 'INSUFFICIENT_SEATS:%', ev.available_seats; END IF;
  UPDATE public.events SET available_seats = available_seats - _quantity, updated_at = now() WHERE id = ev.id;
  INSERT INTO public.bookings (user_id, event_id, quantity, unit_price_minor, total_minor, currency)
  VALUES (uid, ev.id, _quantity, ev.price_minor, ev.price_minor * _quantity, ev.currency) RETURNING * INTO b;
  RETURN b;
END $$;

CREATE OR REPLACE FUNCTION public.cancel_booking(_booking_id uuid)
RETURNS public.bookings LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE b public.bookings; ev_start timestamptz; uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'AUTH_REQUIRED'; END IF;
  SELECT * INTO b FROM public.bookings WHERE id = _booking_id FOR UPDATE;
  IF NOT FOUND OR b.user_id <> uid THEN RAISE EXCEPTION 'BOOKING_NOT_FOUND'; END IF;
  IF b.status = 'cancelled' THEN RAISE EXCEPTION 'ALREADY_CANCELLED'; END IF;
  SELECT starts_at INTO ev_start FROM public.events WHERE id = b.event_id FOR UPDATE;
  IF ev_start <= now() THEN RAISE EXCEPTION 'EVENT_STARTED'; END IF;
  UPDATE public.bookings SET status = 'cancelled', cancelled_at = now() WHERE id = b.id RETURNING * INTO b;
  UPDATE public.events SET available_seats = available_seats + b.quantity, updated_at = now() WHERE id = b.event_id;
  RETURN b;
END $$;

CREATE OR REPLACE FUNCTION public.add_event_seats(_event_id uuid, _seats integer)
RETURNS public.events LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE ev public.events;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
  IF _seats IS NULL OR _seats < 1 THEN RAISE EXCEPTION 'INVALID_SEATS'; END IF;
  UPDATE public.events SET total_seats = total_seats + _seats, available_seats = available_seats + _seats, updated_at = now()
  WHERE id = _event_id RETURNING * INTO ev;
  IF NOT FOUND THEN RAISE EXCEPTION 'EVENT_NOT_FOUND'; END IF;
  RETURN ev;
END $$;

REVOKE EXECUTE ON FUNCTION public.book_event(uuid,integer), public.cancel_booking(uuid), public.add_event_seats(uuid,integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.book_event(uuid,integer), public.cancel_booking(uuid), public.add_event_seats(uuid,integer) TO authenticated, service_role;

INSERT INTO public.venues (id, name, city, address, capacity, is_stadium) VALUES
 ('10000000-0000-0000-0000-000000000001','M. Chinnaswamy Stadium (demo listing)','Bengaluru','MG Road',35000,true),
 ('10000000-0000-0000-0000-000000000002','Phoenix Arena (demo venue)','Bengaluru','Whitefield',4000,false),
 ('10000000-0000-0000-0000-000000000003','Wankhede Stadium (demo listing)','Mumbai','Churchgate',33000,true),
 ('10000000-0000-0000-0000-000000000004','Harbour Hall (demo venue)','Mumbai','Lower Parel',1800,false),
 ('10000000-0000-0000-0000-000000000005','Capital Grounds (demo venue)','Delhi','Okhla',12000,false),
 ('10000000-0000-0000-0000-000000000006','Bay Theatre (demo venue)','Chennai','Besant Nagar',900,false);

INSERT INTO public.events (code,title,description,category,city,venue_id,starts_at,price_minor,total_seats,available_seats,image_url,status,is_demo) VALUES
 ('DEMO-CRK-BLR1','Bengaluru Strikers vs Coastal Kings','Demo T20 fixture for testing the booking flow. Not a real match.','Sports','Bengaluru','10000000-0000-0000-0000-000000000001', now() + interval '21 days',149900,500,500,'https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=1600&q=70','published',true),
 ('DEMO-MUS-BLR2','Nightfall Sessions: Live','Demo concert evening with an indie line-up.','Music','Bengaluru','10000000-0000-0000-0000-000000000002', now() + interval '9 days',249900,300,300,'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1600&q=70','published',true),
 ('DEMO-COM-BLR3','Stand-Up Saturday','Demo comedy showcase.','Comedy','Bengaluru','10000000-0000-0000-0000-000000000002', now() + interval '5 days',79900,150,150,'https://images.unsplash.com/photo-1585699324551-f6c309eedeca?auto=format&fit=crop&w=1600&q=70','published',true),
 ('DEMO-CRK-MUM1','Mumbai Tides vs Capital Lions','Demo T20 fixture.','Sports','Mumbai','10000000-0000-0000-0000-000000000003', now() + interval '30 days',179900,600,600,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=1600&q=70','published',true),
 ('DEMO-THR-MUM2','The Lighthouse Keeper','Demo theatre production.','Theatre','Mumbai','10000000-0000-0000-0000-000000000004', now() + interval '14 days',99900,200,200,'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=1600&q=70','published',true),
 ('DEMO-FES-DEL1','Monsoon Electronic Festival','Demo two-stage electronic festival.','Festival','Delhi','10000000-0000-0000-0000-000000000005', now() + interval '40 days',349900,1000,1000,'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1600&q=70','published',true),
 ('DEMO-MUS-CHN1','Carnatic Under the Stars','Demo classical evening.','Music','Chennai','10000000-0000-0000-0000-000000000006', now() + interval '12 days',59900,120,120,'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1600&q=70','published',true);