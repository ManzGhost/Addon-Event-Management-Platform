package com.eventhub;

import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class EventEmailService {
    private final JavaMailSender sender;
    @Value("${spring.mail.host:}") private String host;
    @Value("${spring.mail.username:}") private String username;
    @Value("${spring.mail.password:}") private String password;
    @Value("${spring.mail.port:587}") private int port;
    @Value("${app.mail.from:EventHub <noreply@eventhub.local>}") private String from;

    public EventEmailService(JavaMailSender sender) { this.sender=sender; }

    public Map<String,Object> send(String to,String name,String regId,String event,String date,String start,String end,String venue,String ticket,String replyTo) {
        Map<String,Object> result=new LinkedHashMap<>();
        result.put("sent",false);result.put("mode","preview");result.put("recipient",to);result.put("timestamp",Instant.now().toString());
        if(to==null||to.isBlank())return result;
        if(host==null||host.isBlank()||username==null||username.isBlank()||password==null||password.isBlank()){
            System.out.println("[EventHub Email] SMTP not configured. Registration saved; confirmation email skipped.");
            return result;
        }
        try {
            MimeMessage message=sender.createMimeMessage();
            MimeMessageHelper helper=new MimeMessageHelper(message,true,"UTF-8");
            helper.setFrom(from);helper.setTo(to);helper.setSubject("Registration confirmed: "+event);
            if(replyTo!=null&&!replyTo.isBlank())helper.setReplyTo(replyTo);
            String html="<div style='font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;border:1px solid #e5e7eb;border-radius:12px'>"
              +"<h2 style='color:#4f46e5'>EventHub · Registration Confirmed</h2><p>Hello <b>"+esc(name)+"</b>,</p>"
              +"<p>Your registration is confirmed.</p><p><b>Registration ID:</b> "+esc(regId)+"</p><p><b>Event:</b> "+esc(event)
              +"</p><p><b>Date:</b> "+esc(date)+"</p><p><b>Time:</b> "+esc(start)+" - "+esc(end)+"</p><p><b>Venue:</b> "+esc(venue)
              +"</p><p><b>Ticket:</b> "+esc(ticket)+"</p><p>Keep your registration ID for check-in.</p></div>";
            helper.setText("Hello "+name+", your registration for "+event+" is confirmed. Registration ID: "+regId,html);
            sender.send(message);result.put("sent",true);result.put("mode","smtp");System.out.println("[EventHub Email] Confirmation sent for "+regId);
        } catch(Exception ex){System.err.println("[EventHub Email] Delivery failed for "+regId+": "+ex.getClass().getSimpleName());}
        return result;
    }
    private String esc(String s){return s==null?"":s.replace("&","&amp;").replace("<","&lt;").replace(">","&gt;").replace("\"","&quot;").replace("'","&#39;");}
}
