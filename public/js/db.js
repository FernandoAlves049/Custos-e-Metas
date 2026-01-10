import { 
    getFirestore, 
    doc, 
    setDoc, 
    getDoc, 
    collection, 
    addDoc, 
    query, 
    where, 
    onSnapshot,
    deleteDoc,
    updateDoc,
    orderBy
} from "firebase/firestore";
import { app } from "./auth.js";

const db = getFirestore(app);

// Helper to get user ref
const getUserRef = (uid) => doc(db, "users", uid);

// Initialize User
export const initializeUser = async (user) => {
    const userRef = getUserRef(user.uid);
    const docSnap = await getDoc(userRef);

    if (!docSnap.exists()) {
        await setDoc(userRef, {
            email: user.email,
            displayName: user.displayName,
            createdAt: new Date()
        });
    }
};

/**
 * SALARY
 */
export const saveSalary = async (uid, amount, payDay) => {
    // Save/Update in a dedicated document or merge into user profile
    // Let's use a dedicated single doc 'current' in a 'salary' subcollection or just a doc named 'salary'
    // Actually, structure says users/{userId}/salary - likely a collection or specific doc? 
    // Let's assume users/{userId}/salary/main as the document.
    const salaryRef = doc(db, `users/${uid}/salary/main`);
    await setDoc(salaryRef, {
        amount: parseFloat(amount),
        payDay: parseInt(payDay)
    });
};

export const subscribeSalary = (uid, callback) => {
    const salaryRef = doc(db, `users/${uid}/salary/main`);
    return onSnapshot(salaryRef, (doc) => {
        if (doc.exists()) {
            callback(doc.data());
        } else {
            callback(null);
        }
    });
};

/**
 * SAVINGS
 */
export const addSaving = async (uid, data) => {
    const colRef = collection(db, `users/${uid}/savings`);
    await addDoc(colRef, {
        ...data,
        amount: parseFloat(data.amount),
        goal: data.goal ? parseFloat(data.goal) : 0,
        createdAt: new Date()
    });
};

export const subscribeSavings = (uid, callback) => {
    const q = query(collection(db, `users/${uid}/savings`), orderBy("createdAt", "desc"));
    return onSnapshot(q, (snapshot) => {
        const list = snapshot.docs.map(d => ({id: d.id, ...d.data()}));
        callback(list);
    });
};

export const deleteSaving = async (uid, id) => {
    await deleteDoc(doc(db, `users/${uid}/savings/${id}`));
};

/**
 * SUBSCRIPTIONS & FIXED EXPENSES
 */
export const addSubscription = async (uid, data) => {
    const colRef = collection(db, `users/${uid}/subscriptions`);
    await addDoc(colRef, {
        ...data,
        amount: parseFloat(data.amount),
        billingDay: parseInt(data.billingDay),
        createdAt: new Date()
    });
};

export const subscribeSubscriptions = (uid, callback) => {
    const q = query(collection(db, `users/${uid}/subscriptions`), orderBy("billingDay", "asc"));
    return onSnapshot(q, (snapshot) => {
        const list = snapshot.docs.map(d => ({id: d.id, ...d.data()}));
        callback(list);
    });
};

export const deleteSubscription = async (uid, id) => {
    await deleteDoc(doc(db, `users/${uid}/subscriptions/${id}`));
};

/**
 * LOANS
 */
export const addLoan = async (uid, data) => {
    const colRef = collection(db, `users/${uid}/loans`);
    await addDoc(colRef, {
        ...data,
        amount: parseFloat(data.amount),
        status: 'open', // open | paid
        createdAt: new Date()
    });
};

export const toggleLoanStatus = async (uid, id, currentStatus) => {
    const newStatus = currentStatus === 'open' ? 'paid' : 'open';
    await updateDoc(doc(db, `users/${uid}/loans/${id}`), {
        status: newStatus
    });
};

export const subscribeLoans = (uid, callback) => {
    const q = query(collection(db, `users/${uid}/loans`), orderBy("dueDate", "asc"));
    return onSnapshot(q, (snapshot) => {
        const list = snapshot.docs.map(d => ({id: d.id, ...d.data()}));
        callback(list);
    });
};

export const deleteLoan = async (uid, id) => {
    await deleteDoc(doc(db, `users/${uid}/loans/${id}`));
};

/**
 * CREDIT CARDS
 */
// Config (Single card for MVP or list? Requirement says "Nome do cartão" implying maybe multiple, but usually people only track main one closely.
// The UI shows "Cartão de Crédito" header. Let's support 1 'main' card configuration for simplicity as per "simple" requirement, 
// OR a collection. The modal assumes one edit action but maybe creates one?
// Let's treat it as a collection but primarily use the first one for the dashboard summary.
export const saveCreditCardConfig = async (uid, data) => {
    // Check if exists, else create. For simplicity, let's just add/update a 'default' card
    // or allow multiple? The form is "Configurar Cartão".
    // Let's use a specific ID 'default' for the main card.
    const cardRef = doc(db, `users/${uid}/creditCards/default`);
    await setDoc(cardRef, {
        ...data,
        limit: parseFloat(data.limit),
        closeDay: parseInt(data.closeDay),
        dueDay: parseInt(data.dueDay)
    });
};

export const subscribeCreditCard = (uid, callback) => {
    const cardRef = doc(db, `users/${uid}/creditCards/default`);
    return onSnapshot(cardRef, (doc) => {
        if (doc.exists()) {
            callback({id: doc.id, ...doc.data()});
        } else {
            callback(null);
        }
    });
};

// Credit Card Transactions
export const addCreditCardTransaction = async (uid, data) => {
    // Add to 'expenses' collection within the default card
    const colRef = collection(db, `users/${uid}/creditCards/default/expenses`);
    await addDoc(colRef, {
        ...data,
        amount: parseFloat(data.amount),
        installments: parseInt(data.installments),
        createdAt: new Date()
    });
};

export const subscribeCCExpenses = (uid, callback) => {
    const q = query(collection(db, `users/${uid}/creditCards/default/expenses`), orderBy("createdAt", "desc"));
    return onSnapshot(q, (snapshot) => {
        const list = snapshot.docs.map(d => ({id: d.id, ...d.data()}));
        callback(list);
    });
};

export const deleteCCExpense = async (uid, id) => {
    await deleteDoc(doc(db, `users/${uid}/creditCards/default/expenses/${id}`));
};
