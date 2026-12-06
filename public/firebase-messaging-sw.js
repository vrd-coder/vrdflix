/* Firebase Messaging is loaded into the generated PWA service worker. */
importScripts('https://www.gstatic.com/firebasejs/12.13.0/firebase-app-compat.js')
importScripts('https://www.gstatic.com/firebasejs/12.13.0/firebase-messaging-compat.js')

firebase.initializeApp({
  apiKey: 'AIzaSyBOyeLMNXKsQQW79m-Zid-fkal4uLgitWU',
  authDomain: 'vrdflix.firebaseapp.com',
  projectId: 'vrdflix',
  storageBucket: 'vrdflix.firebasestorage.app',
  messagingSenderId: '847231014630',
  appId: '1:847231014630:web:3bd7b29789b5279ee18d27',
})

firebase.messaging()
