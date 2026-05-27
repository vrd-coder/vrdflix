import { initializeApp } from 'firebase/app'

import {
  getAuth,
  GoogleAuthProvider
} from 'firebase/auth'

import {
  getFirestore
} from 'firebase/firestore'

const firebaseConfig = {
  apiKey:
    'AIzaSyBOyeLMNXKsQQW79m-Zid-fkal4uLgitWU',

  authDomain:
    'vrdflix.firebaseapp.com',

  projectId: 'vrdflix',

  storageBucket:
    'vrdflix.firebasestorage.app',

  messagingSenderId:
    '847231014630',

  appId:
    '1:847231014630:web:3bd7b29789b5279ee18d27'
}

const app =
  initializeApp(firebaseConfig)

const auth = getAuth(app)

const googleProvider =
  new GoogleAuthProvider()

const db = getFirestore(app)

export {
  auth,
  googleProvider,
  db
}