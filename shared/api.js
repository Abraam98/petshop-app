'use strict';
/* طبقة الاتصال بـ Firebase (تسجيل الدخول + قاعدة البيانات اللحظية).
   لازم firebase-config.js يتحمّل قبل الملف ده. */
(function () {
  if (!window.FIREBASE_CONFIG || !window.FIREBASE_CONFIG.apiKey || /PASTE|YOUR_/i.test(window.FIREBASE_CONFIG.apiKey)) {
    window.api = null; window.API_ERROR = 'firebase-config.js لم يتم ضبطه بعد';
    return;
  }
  firebase.initializeApp(window.FIREBASE_CONFIG);
  const auth = firebase.auth(), fs = firebase.firestore();
  try { fs.settings({ experimentalAutoDetectLongPolling: true, merge: true }); } catch (e) { /* ignore */ }
  if (window.API_PERSIST) { try { fs.enablePersistence({ synchronizeTabs: true }).catch(() => {}); } catch (e) { /* ignore */ } }
  const FV = firebase.firestore.FieldValue;
  let secondary = null;
  const withId = d => ({ ...d.data(), id: d.id });

  window.api = {
    uid: () => (auth.currentUser ? auth.currentUser.uid : null),
    onAuth: cb => auth.onAuthStateChanged(u => cb(u ? { uid: u.uid } : null)),
    signIn: (email, pass) => auth.signInWithEmailAndPassword(email, pass).then(c => c.user.uid),
    signUp: (email, pass) => auth.createUserWithEmailAndPassword(email, pass).then(c => c.user.uid),
    signOut: () => auth.signOut(),
    changePassword: pass => auth.currentUser.updatePassword(pass),
    /* إنشاء حساب لشخص تاني (مساعد) من غير ما نخرج من حساب المالك */
    async createOther(email, pass) {
      secondary = secondary || firebase.initializeApp(window.FIREBASE_CONFIG, 'secondary');
      const a = secondary.auth();
      const c = await a.createUserWithEmailAndPassword(email, pass);
      const uid = c.user.uid; await a.signOut(); return uid;
    },
    newId: col => fs.collection(col).doc().id,
    listen(col, cb, opt) {
      let q = fs.collection(col);
      if (opt && opt.where) q = q.where(opt.where[0], '==', opt.where[1]);
      return q.onSnapshot(s => cb(s.docs.map(withId)), e => { console.error(col, e); if (window.onApiError) window.onApiError(col, e); });
    },
    listenDoc(col, id, cb) {
      return fs.collection(col).doc(id).onSnapshot(d => cb(d.exists ? withId(d) : null), e => { console.error(col, e); if (window.onApiError) window.onApiError(col, e); });
    },
    get: (col, id) => fs.collection(col).doc(id).get().then(d => (d.exists ? withId(d) : null)),
    set: (col, id, data) => fs.collection(col).doc(id).set(data),
    update: (col, id, data) => fs.collection(col).doc(id).update(data),
    del: (col, id) => fs.collection(col).doc(id).delete(),
    batch() {
      const b = fs.batch();
      return {
        set: (c, i, d) => b.set(fs.collection(c).doc(i), d),
        update: (c, i, d) => b.update(fs.collection(c).doc(i), d),
        del: (c, i) => b.delete(fs.collection(c).doc(i)),
        commit: () => b.commit()
      };
    },
    inc: n => FV.increment(n)
  };
})();
