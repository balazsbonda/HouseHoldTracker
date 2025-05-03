-- This is a SQL script you can run in the Supabase SQL Editor to diagnose the issue

-- Check all household members for a specific household
SELECT 
  hm.*,
  p.name as profile_name,
  p.email as profile_email
FROM 
  household_members hm
LEFT JOIN 
  profiles p ON hm.user_id = p.id
WHERE 
  hm.household_id = 'YOUR_HOUSEHOLD_ID_HERE';

-- Check if there are any RLS policies that might be affecting the query
SELECT 
  tablename, 
  policyname, 
  permissive, 
  roles, 
  cmd, 
  qual, 
  with_check
FROM 
  pg_policies 
WHERE 
  tablename = 'household_members';

-- Check if the user has the correct permissions
SELECT 
  grantee, 
  table_name, 
  privilege_type
FROM 
  information_schema.role_table_grants
WHERE 
  table_name = 'household_members';
