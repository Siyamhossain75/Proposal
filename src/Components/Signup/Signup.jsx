import React, { useState } from 'react';
import pic from '../../../src/assets/cartoon.jpg'
export default function DateProposalFlow() {
  // Navigation & UI Views
  const [currentStep, setCurrentStep] = useState(1);
  const [isAdminView, setIsAdminView] = useState(false);
  const [noButtonPos, setNoButtonPos] = useState({ top: 'auto', left: 'auto', position: 'static' });
  
  // User Responses State
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [selectedFood, setSelectedFood] = useState('');
  const [status, setStatus] = useState('Pending...');

  // Runaway button logic
  const moveNoButton = (e) => {
    e.preventDefault();
    const randomTop = Math.floor(Math.random() * 70) + 15;
    const randomLeft = Math.floor(Math.random() * 70) + 15;
    setNoButtonPos({
      position: 'fixed',
      top: `${randomTop}%`,
      left: `${randomLeft}%`,
    });
  };

  const nextStep = () => setCurrentStep((prev) => prev + 1);

  const handleAcceptProposal = () => {
    setStatus('Accepted Proposal! 💕');
    nextStep();
  };

  const handleFinalConfirmation = () => {
    setStatus('Confirmed & Waiting for pickup! 🚗');
    nextStep();
  };

  const foods = [
    { id: 'pizza', name: 'Pizza', icon: '🍕' },
    { id: 'sushi', name: 'Sushi', icon: '🍣' },
    { id: 'burgers', name: 'Burgers', icon: '🍔' },
    { id: 'pasta', name: 'Pasta', icon: '🍝' },
    { id: 'tacos', name: 'Tacos', icon: '🌮' },
    { id: 'ramen', name: 'Ramen', icon: '🍜' },
  ];

  return (
    <div style={styles.pageBackground}>
      
      {/* Secret Dev/Admin Toggle at the top */}
      <button 
        onClick={() => setIsAdminView(!isAdminView)} 
        style={styles.adminToggle}
      >
        {isAdminView ? "← Back to Website" : "⚙️ View Admin Dashboard"}
      </button>

      {/* ================= ADMIN DASHBOARD VIEW ================= */}
      {isAdminView ? (
        <div style={styles.dashboardCard}>
          <div style={styles.dashboardHeader}>
            <h2>📊 Admin Proposal Tracker</h2>
            <p>Live status updates from your crush</p>
          </div>
          
          <div style={styles.metricsGrid}>
            <div style={styles.metricBox}>
              <span style={styles.metricLabel}>Current Status</span>
              <span style={{...styles.metricValue, color: status.includes('Accepted') || status.includes('Confirmed') ? '#C84B61' : '#65536B'}}>
                {status}
              </span>
            </div>
            
            <div style={styles.metricBox}>
              <span style={styles.metricLabel}>Chosen Date</span>
              <span style={styles.metricValue}>{date ? date : 'Not selected yet'}</span>
            </div>

            <div style={styles.metricBox}>
              <span style={styles.metricLabel}>Pickup Time</span>
              <span style={styles.metricValue}>{time ? time : 'Not selected yet'}</span>
            </div>

            <div style={styles.metricBox}>
              <span style={styles.metricLabel}>Dinner Craving</span>
              <span style={styles.metricValue}>{selectedFood ? selectedFood : 'Not selected yet'}</span>
            </div>
          </div>

          {status.includes('Confirmed') && (
            <div style={styles.alertBanner}>
              🚀 <strong>Action Required:</strong> Be ready to pick them up at {time} on {date} with some {selectedFood}!
            </div>
          )}
        </div>
      ) : (
        
        // ================= USER FLOW VIEW (PROPOSAL) =================
        <>
          {currentStep < 5 ? (
            <>
              <div style={{ ...styles.flower, top: '22%', left: '30%' }}>🌸</div>
              <div style={{ ...styles.flower, bottom: '22%', left: '12%' }}>🌸</div>
            </>
          ) : (
            <div style={styles.heartsRow}>
              <span>💖</span><span>💖💖</span><span>💖</span>
            </div>
          )}

          <div style={styles.card}>
            {/* STEP 1: THE PROPOSAL */}
            {currentStep === 1 && (
              <div>
                <div style={styles.imageContainer}>
                  <img src="https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?q=80&w=500" alt="Cat" style={styles.catImage} />
                </div>
                <h1 style={styles.heading}>🌸 Will you go on a date with me? 🌸</h1>
                <div style={styles.buttonContainer}>
                  <button onClick={handleAcceptProposal} style={styles.yesButton}>YES 💕</button>
                  <button 
                    onMouseEnter={moveNoButton} onClick={moveNoButton} onTouchStart={moveNoButton}
                    style={{ ...styles.noButton, ...noButtonPos }}
                  >
                    no... 🙈
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: THE SHOCK */}
            {currentStep === 2 && (
              <div style={styles.fadeIn}>
                <div style={styles.spongebobContainer}>
                  <img src={pic} alt="SpongeBob" style={styles.spongebobImage} />
                </div>
                <h1 style={styles.shockHeading}>WAIT YOU ACTUALLY<br />SAID YES?? 😭</h1>
                <p style={styles.subtext}>I was so ready for you to say no 🥺</p>
                <button onClick={nextStep} style={styles.okayButton}>okay okay! →</button>
              </div>
            )}

            {/* STEP 3: SCHEDULER */}
            {currentStep === 3 && (
              <div style={styles.fadeIn}>
                <div style={styles.calendarEmojiContainer}>🗓️🐾</div>
                <h1 style={{ ...styles.heading, marginBottom: '25px', fontSize: '1.9rem' }}>So··· when are you free?</h1>
                
                <div style={styles.inputGroup}>
                  <label style={styles.inputLabel}>Pick a Day ✨</label>
                  <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={styles.inputField} />
                </div>

                <div style={styles.inputGroup}>
                  <label style={styles.inputLabel}>What Time? ⏰</label>
                  <input type="time" value={time} onChange={(e) => setTime(e.target.value)} style={styles.inputField} />
                </div>

                <button onClick={nextStep} disabled={!date || !time} style={{ ...styles.submitButton, opacity: (!date || !time) ? 0.6 : 1 }}>
                  set the date! 💌
                </button>
              </div>
            )}

            {/* STEP 4: FOOD SELECTION */}
            {currentStep === 4 && (
              <div style={styles.fadeIn}>
                <h1 style={{ ...styles.heading, marginBottom: '30px', fontSize: '1.9rem' }}>What are we feeling? 🍜✨</h1>
                <div style={styles.foodGrid}>
                  {foods.map((food) => (
                    <button
                      key={food.id}
                      onClick={() => {
                        setSelectedFood(food.name);
                        handleFinalConfirmation();
                      }}
                      style={styles.foodCard}
                    >
                      <span style={{ fontSize: '1.6rem', marginBottom: '4px' }}>{food.icon}</span>
                      <span style={styles.foodName}>{food.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 5: FINAL CONFIRMATION */}
            {currentStep === 5 && (
              <div style={styles.fadeIn}>
                <div style={styles.shrekContainer}>
                  <img src="https://images.unsplash.com/photo-1568605114967-8130f3a36994?q=80&w=300" alt="Profile" style={styles.shrekImage} />
                </div>
                <h1 style={styles.finalHeading}>glad you didn't say no. be ready by 6, I'm coming to get you 🚗</h1>
                <p style={styles.psText}>normal people text. I (Siyam) made a website on Replit during lunch. for you. no big deal.</p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

const styles = {
  // Appended and updated styling sheets
  pageBackground: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', backgroundColor: '#E2EFE0', fontFamily: '"Nunito", "Segoe UI", sans-serif', position: 'relative', overflow: 'hidden', padding: '20px', boxSizing: 'border-box' },
  adminToggle: { position: 'absolute', top: '20px', padding: '10px 18px', backgroundColor: '#ffffff', color: '#4A2822', border: '1px solid rgba(0,0,0,0.1)', borderRadius: '20px', cursor: 'pointer', fontWeight: '600', fontSize: '0.85rem', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', zIndex: '1000' },
  card: { width: '100%', maxWidth: '450px', backgroundColor: '#F7EDF0', borderRadius: '42px', padding: '45px 32px', boxSizing: 'border-box', textAlign: 'center', zIndex: 10 },
  flower: { position: 'absolute', fontSize: '1.2rem', opacity: 0.6, userSelect: 'none' },
  heading: { fontSize: '1.75rem', fontWeight: '700', color: '#4A2822', lineHeight: '1.4', margin: '0 0 40px 0' },
  buttonContainer: { display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '24px', minHeight: '60px' },
  yesButton: { padding: '14px 32px', backgroundColor: '#F693A6', color: '#FFFFFF', fontSize: '0.95rem', fontWeight: '700', border: 'none', borderRadius: '50px', cursor: 'pointer' },
  noButton: { padding: '14px 32px', backgroundColor: '#D7CBE3', color: '#65536B', fontSize: '0.95rem', fontWeight: '500', border: 'none', borderRadius: '50px', cursor: 'pointer', whiteSpace: 'nowrap', zIndex: 999 },
  imageContainer: { width: '150px', height: '150px', margin: '0 auto 35px auto', borderRadius: '35px', overflow: 'hidden' },
  catImage: { width: '100%', height: '100%', objectFit: 'cover', transform: 'rotate(180deg) scaleX(-1)' },
  spongebobContainer: { width: '145px', height: '125px', backgroundColor: '#2373CE', borderRadius: '28px', margin: '0 auto 30px auto', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  spongebobImage: { width: '85px', height: 'auto', objectFit: 'contain' },
  shockHeading: { fontSize: '2.1rem', fontWeight: '800', color: '#4A2524', lineHeight: '1.2', margin: '0 0 18px 0', textTransform: 'uppercase' },
  subtext: { fontSize: '0.95rem', color: '#765B58', margin: '0 0 25px 0', fontWeight: '500' },
  okayButton: { padding: '15px 45px', backgroundColor: '#F4A2B4', color: '#A85265', fontSize: '0.95rem', fontWeight: '600', border: 'none', borderRadius: '50px', cursor: 'pointer' },
  calendarEmojiContainer: { fontSize: '2.5rem', marginBottom: '15px', display: 'flex', justifyContent: 'center', gap: '5px' },
  inputGroup: { textAlign: 'left', marginBottom: '20px' },
  inputLabel: { fontSize: '0.85rem', color: '#5C403C', fontWeight: '600', display: 'block', marginBottom: '8px' },
  inputField: { width: '100%', padding: '14px 18px', borderRadius: '18px', border: '1px solid rgba(0,0,0,0.06)', backgroundColor: '#FAF3F5', color: '#4A2822', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' },
  submitButton: { width: '100%', padding: '16px', backgroundColor: '#EB9BB1', color: '#FFFFFF', fontSize: '1rem', fontWeight: '600', border: 'none', borderRadius: '50px', cursor: 'pointer', marginTop: '15px' },
  foodGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px', marginTop: '10px' },
  foodCard: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '16px 10px', borderRadius: '24px', border: 'none', cursor: 'pointer', backgroundColor: '#F1E6E9' },
  foodName: { fontSize: '0.8rem', color: '#5C403C', fontWeight: '600' },
  shrekContainer: { width: '135px', height: '135px', margin: '0 auto 35px auto', borderRadius: '50%', overflow: 'hidden', border: '1px solid rgba(0,0,0,0.05)' },
  shrekImage: { width: '100%', height: '100%', objectFit: 'cover' },
  finalHeading: { fontSize: '1.65rem', fontWeight: '700', color: '#4A2822', lineHeight: '1.45', margin: '0 0 25px 0' },
  psText: { fontSize: '0.75rem', fontStyle: 'italic', color: '#917976', lineHeight: '1.5', margin: '0 auto', maxWidth: '320px' },
  heartsRow: { position: 'absolute', bottom: '100px', display: 'flex', gap: '30px', fontSize: '1.1rem', opacity: 0.7 },
  footer: { position: 'absolute', bottom: '40px', fontSize: '0.75rem', color: '#7D8B7A', fontWeight: '500' },
  fadeIn: { animation: 'fadeIn 0.4s ease-out' },

  /* --- Dashboard Styles --- */
  dashboardCard: { width: '100%', maxWidth: '650px', backgroundColor: '#ffffff', borderRadius: '28px', padding: '40px', boxSizing: 'border-box', boxShadow: '0 15px 35px rgba(0,0,0,0.05)', zIndex: 10 },
  dashboardHeader: { borderBottom: '1px solid #f0f0f0', paddingBottom: '20px', marginBottom: '25px', textAlign: 'left' },
  metricsGrid: { display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px' },
  metricBox: { backgroundColor: '#F9F1F3', padding: '20px', borderRadius: '16px', display: 'flex', flexDirection: 'column', textAlign: 'left' },
  metricLabel: { fontSize: '0.8rem', color: '#8A7376', fontWeight: '600', textTransform: 'uppercase', marginBottom: '6px' },
  metricValue: { fontSize: '1.1rem', color: '#4A2822', fontWeight: '700' },
  alertBanner: { marginTop: '30px', padding: '15px 20px', backgroundColor: '#E2F0D9', color: '#385723', borderRadius: '12px', fontSize: '0.9rem', textAlign: 'left', border: '1px solid #C5E0B4' }
};