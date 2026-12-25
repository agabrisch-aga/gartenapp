alter table journal_entries alter column date drop not null;
alter table journal_entries alter column title drop not null;

alter table journal_entries add column if not exists entry_type text not null default 'notiz';
alter table journal_entries add column if not exists tags text[] not null default '{}';

alter table journal_entries drop constraint if exists journal_entries_entry_type_check;
alter table journal_entries add constraint journal_entries_entry_type_check check (
  entry_type in ('notiz', 'erfahrung', 'beobachtung', 'pflege', 'problem', 'erfolg')
);
