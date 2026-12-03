import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { supabase } from '../../config/supabase';

@Injectable()
export class CertificatesService {
  async list(studentId: string) {
    const { data, error } = await supabase
      .from('certificates')
      .select('*, bookings(*), courses(*)')
      .eq('student_id', studentId)
      .order('issued_at', { ascending: false });
    if (error) throw error;
    return { data: data || [] };
  }

  async get(id: string, studentId: string) {
    const { data, error } = await supabase
      .from('certificates')
      .select('*, bookings(*), courses(*)')
      .eq('id', id)
      .eq('student_id', studentId)
      .single();
    if (error || !data) throw new NotFoundException('Certificate not found');
    return data;
  }

  async generateForBooking(bookingId: string) {
    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .select('id, student_id, tutor_id, course_id, date, start_time, duration_minutes, total_price, tutors(name, name_ar), courses(title, title_ar)')
      .eq('id', bookingId)
      .eq('status', 'completed')
      .single();

    if (bookingError || !booking) throw new NotFoundException('Completed booking not found');

    const { data: existing } = await supabase
      .from('certificates')
      .select('id')
      .eq('booking_id', bookingId)
      .maybeSingle();

    if (existing) return existing;

    const { data: student } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('user_id', booking.student_id)
      .maybeSingle();

    const tutorName = (booking.tutors as any)?.name || 'Tutor';
    const courseTitle = (booking.courses as any)?.title || 'Course';
    const date = new Date(booking.date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

    const certificateHtml = this.generateCertificateHtml({
      studentName: student?.full_name || 'Student',
      tutorName,
      courseTitle,
      date,
      duration: `${booking.duration_minutes} minutes`,
    });

    const fileName = `certificate-${bookingId}.html`;
    const { data: upload, error: uploadError } = await supabase.storage
      .from('certificates')
      .upload(fileName, certificateHtml, { contentType: 'text/html', upsert: true });

    if (uploadError) throw uploadError;

    const { data: urlData } = supabase.storage.from('certificates').getPublicUrl(fileName);

    const { data, error } = await supabase
      .from('certificates')
      .insert({
        booking_id: bookingId,
        student_id: booking.student_id,
        course_id: booking.course_id,
        certificate_url: urlData.publicUrl,
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  private generateCertificateHtml(data: { studentName: string; tutorName: string; courseTitle: string; date: string; duration: string }) {
    const studentName = this.escapeHtml(data.studentName);
    const tutorName = this.escapeHtml(data.tutorName);
    const courseTitle = this.escapeHtml(data.courseTitle);
    const date = this.escapeHtml(data.date);
    const duration = this.escapeHtml(data.duration);

    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Certificate of Completion</title>
  <style>
    @page { margin: 0; size: A4 landscape; }
    body { margin: 0; padding: 40px; font-family: 'Georgia', serif; background: #fafafa; }
    .certificate { border: 4px solid #4f46e5; border-radius: 8px; padding: 40px; background: white; position: relative; max-width: 800px; margin: 0 auto; box-shadow: 0 10px 40px rgba(0,0,0,0.1); }
    .border-inner { border: 2px solid #e0e7ff; border-radius: 4px; padding: 30px; }
    .logo { text-align: center; margin-bottom: 20px; }
    .logo h1 { color: #4f46e5; font-size: 28px; margin: 0; font-weight: bold; }
    .title { text-align: center; font-size: 32px; color: #1e293b; margin: 30px 0; font-weight: 600; text-transform: uppercase; letter-spacing: 2px; }
    .subtitle { text-align: center; font-size: 18px; color: #64748b; margin-bottom: 40px; }
    .recipient { text-align: center; font-size: 28px; color: #4f46e5; font-weight: bold; margin: 20px 0; text-transform: capitalize; }
    .details { text-align: center; color: #374151; line-height: 2; font-size: 16px; }
    .details strong { color: #1e293b; }
    .footer { display: flex; justify-content: space-between; margin-top: 50px; padding-top: 20px; border-top: 1px solid #e5e7eb; font-size: 14px; color: #6b7280; }
    .signature { text-align: center; }
    .signature-line { border-bottom: 1px solid #9ca3af; width: 200px; margin: 0 auto 5px; }
  </style>
</head>
<body>
  <div class="certificate">
    <div class="border-inner">
      <div class="logo"><h1>Teach Me</h1></div>
      <div class="title">Certificate of Completion</div>
      <div class="subtitle">This certifies that</div>
      <div class="recipient">${studentName}</div>
      <div class="details">
        has successfully completed the course<br>
        <strong>${courseTitle}</strong><br>
        with <strong>${tutorName}</strong><br>
        on <strong>${date}</strong> · Duration: <strong>${duration}</strong>
      </div>
      <div class="footer">
        <div class="signature">
          <div class="signature-line"></div>
          <div>Authorized Signature</div>
        </div>
        <div class="signature">
          <div class="signature-line"></div>
          <div>Date: ${date}</div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>
    `.trim();
  }

  private escapeHtml(value: string): string {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}