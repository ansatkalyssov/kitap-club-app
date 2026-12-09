-- reader_rank жылдамырақ.
--
-- Supabase Query Performance бойынша ең көп уақытты осы функция алады:
-- басты бетті әр ашқанда шақырылады (2 904 шақыру, орташа 100 мс, ең көбі
-- 711 мс). Бұрын ол әр оқырман үшін бөлек ішкі сұрау жасап, оның ұпайын
-- қосатын — 325 оқырман болса, point_events кестесіне 325 рет баратын.
--
-- Енді ұпай бір GROUP BY арқылы бір рет қосылады. Реті бұрынғыдай,
-- readers_directory-мен бірдей: алдымен ұпай, сосын аты.

create or replace function public.reader_rank(target uuid)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  with sums as (
    select user_id, sum(points) as pts
    from point_events
    group by user_id
  ),
  ranked as (
    select
      p.id,
      row_number() over (order by coalesce(s.pts, 0) desc, p.name nulls last) as rn
    from profiles p
    left join sums s on s.user_id = p.id
  )
  select rn::integer from ranked where id = target and auth.uid() is not null;
$$;

grant execute on function public.reader_rank(uuid) to authenticated;
