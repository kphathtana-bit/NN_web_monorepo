import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';

// Load env variables manually from .env
const envFile = readFileSync('.env', 'utf8');
const env = {};
envFile.split('\n').forEach(line => {
  const match = line.match(/^([^=]+)=(.*)$/);
  if (match) {
    let val = match[2].trim();
    if (val.startsWith('"') && val.endsWith('"')) {
      val = val.slice(1, -1);
    }
    env[match[1].trim()] = val;
  }
});

const url = env.VITE_SUPABASE_URL || 'https://uxlbrtcsqdkwnohapaxj.supabase.co';
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;

console.log('Testing connection to Supabase...');
console.log('URL:', url);
console.log('Key length:', key ? key.length : 0);

const supabase = createClient(url, key);

async function testLogin() {
  const email = 'khampongptn08@gmail.com';
  const password = 'Kp123456789^_^';
  
  console.log(`Attempting login for: ${email}`);
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });
    
    if (error) {
      console.error('❌ Login failed with error:');
      console.error('Code/Status:', error.status);
      console.error('Message:', error.message);
    } else {
      console.log('✅ Login successful!');
      console.log('User ID:', data.user.id);
      console.log('Email:', data.user.email);
      console.log('Checking roles for user...');
      
      const { data: roleData, error: roleError } = await supabase
        .from('user_roles')
        .select('*')
        .eq('user_id', data.user.id);
        
      if (roleError) {
        console.error('❌ Failed to fetch roles:', roleError.message);
      } else {
        console.log('Roles found:', roleData);
      }
    }
  } catch (err) {
    console.error('❌ Caught exception during login:', err);
  }
}

testLogin();
