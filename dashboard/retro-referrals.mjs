import { collection, query, where, getDocs, doc, updateDoc, addDoc, serverTimestamp, increment } from 'firebase/firestore';
import { db } from './lib/firebase.js';

const REFERRAL_BONUS = 250;

async function processRetroactiveReferrals() {
    try {
        console.log('Starting retroactive referral processing...');
        // Process users who are ALREADY verified
        const usersSnap = await getDocs(query(collection(db, 'users'), where('isVerified', '==', true)));
        console.log(`Found ${usersSnap.size} verified users in database. Checking eligibility...`);

        let payoutsCount = 0;

        for (const userSnap of usersSnap.docs) {
            const uid = userSnap.id;
            const u = userSnap.data();

            if (u.referredBy && !u.referralRewardPaid) {
                const qReferrer = query(collection(db, 'users'), where('referralCode', '==', u.referredBy));
                const referrerDocs = await getDocs(qReferrer);

                if (!referrerDocs.empty) {
                    const referrerId = referrerDocs.docs[0].id;
                    const rData = referrerDocs.docs[0].data();

                    if (rData.isVerified === true) {
                        console.log(`Crediting 250 to parrain (${referrerId}) and filleul (${uid})`);
                        
                        // Pay the parrain
                        await updateDoc(doc(db, 'users', referrerId), {
                            walletBalance: increment(REFERRAL_BONUS),
                            updatedAt: serverTimestamp()
                        });
                        await addDoc(collection(db, 'notifications'), {
                            uid: referrerId,
                            type: 'system',
                            title: 'Bonus de parrainage ! 🎁',
                            body: `Vous avez reçu ${REFERRAL_BONUS} FCFA de bonus car votre filleul ${u.prenom || ''} ${u.nom || ''} est maintenant vérifié.`,
                            read: false,
                            createdAt: serverTimestamp(),
                        });

                        // Pay the filleul
                        await updateDoc(doc(db, 'users', uid), {
                            walletBalance: increment(REFERRAL_BONUS),
                            referralRewardPaid: true,
                            updatedAt: serverTimestamp()
                        });
                        await addDoc(collection(db, 'notifications'), {
                            uid: uid,
                            type: 'system',
                            title: 'Bonus de bienvenue ! 🎁',
                            body: `Vous avez reçu ${REFERRAL_BONUS} FCFA de bonus de parrainage suite à votre vérification.`,
                            read: false,
                            createdAt: serverTimestamp(),
                        });

                        payoutsCount++;
                    }
                }
            }
        }
        
        console.log(`Finished processing. Successfully paid out ${payoutsCount * 2} bonuses (${payoutsCount} pairs of parrain/filleul).`);
        process.exit(0);
    } catch (error) {
        console.error('Error processing referrals:', error);
        process.exit(1);
    }
}

processRetroactiveReferrals();
