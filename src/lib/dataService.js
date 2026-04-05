import { supabase } from './supabase';

export async function saveUpload(userId, filename, parsedData) {
  // Mark all previous uploads as not current
  await supabase
    .from('uploads')
    .update({ is_current: false })
    .eq('is_current', true);

  // Insert new upload
  const { data: upload, error: uploadErr } = await supabase
    .from('uploads')
    .insert({ uploaded_by: userId, filename, is_current: true })
    .select()
    .single();

  if (uploadErr) throw uploadErr;

  // Insert parsed data
  const { error: dataErr } = await supabase
    .from('parsed_data')
    .insert({ upload_id: upload.id, data_json: parsedData });

  if (dataErr) throw dataErr;

  return upload;
}

export async function loadCurrentData() {
  const { data: upload, error: uploadErr } = await supabase
    .from('uploads')
    .select('id, filename, uploaded_at, uploaded_by')
    .eq('is_current', true)
    .single();

  if (uploadErr || !upload) return null;

  const { data: parsed, error: dataErr } = await supabase
    .from('parsed_data')
    .select('data_json')
    .eq('upload_id', upload.id)
    .single();

  if (dataErr || !parsed) return null;

  return {
    upload,
    data: parsed.data_json,
  };
}

export async function listUploads() {
  const { data, error } = await supabase
    .from('uploads')
    .select('id, filename, uploaded_at, is_current, profiles(display_name)')
    .order('uploaded_at', { ascending: false })
    .limit(20);

  if (error) throw error;
  return data;
}
