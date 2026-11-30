<template>
  <div class="mq">
    <PageSkeleton v-if="loading && !d" :rows="4" label="Memuat munaqosyah" />
    <p v-else-if="loadError" class="kg-note is-danger" role="alert">{{ loadError }}</p>

    <template v-else-if="d">
      <!-- the stages, left to right; tap one to jump to its card -->
      <ol class="mq-steps" aria-label="Tahapan munaqosyah">
        <li v-for="(s, i) in steps" :key="s.key" :class="`is-${s.state}`">
          <button type="button" class="mq-step" :disabled="!s.target" @click="jump(s.target)">
            <span class="mq-step-dot" aria-hidden="true">{{ s.state === 'done' ? '✓' : i + 1 }}</span>
            <span class="mq-step-text">
              <strong>{{ s.label }}</strong>
              <small>{{ s.hint }}</small>
            </span>
          </button>
        </li>
      </ol>

      <!-- 1. test details -->
      <section id="mq-tes" class="kg-panel mq-card">
        <div class="kg-card-top">
          <h2>Data tes</h2>
          <button v-if="open" type="button" class="kg-btn kg-btn-sm" @click="openSetup">Ubah</button>
        </div>
        <dl class="mq-facts">
          <div><dt>Tingkat</dt><dd>{{ d.levels[m.level] || 'Dasar (Jilid)' }}</dd></div>
          <div><dt>Tanggal tes</dt><dd>{{ testDaysLabel(m.testFrom, m.testTo) || 'Belum diisi' }}</dd></div>
          <div><dt>Penyelenggara</dt><dd>{{ m.organizer || '–' }}</dd></div>
          <div><dt>Tempat</dt><dd>{{ m.place || '–' }}</dd></div>
          <div><dt>Nomor SK</dt><dd>{{ m.skNumber || '–' }}</dd></div>
        </dl>
      </section>

      <!-- 2. participant numbers -->
      <section id="mq-nomor" class="kg-panel mq-card">
        <div class="kg-card-top">
          <h2>Nomor peserta</h2>
          <button v-if="open && rows.length" type="button" class="kg-btn kg-btn-sm" @click="openNumbers">{{ sum.numbered ? 'Atur ulang' : 'Atur nomor' }}</button>
        </div>
        <p v-if="!rows.length" class="kg-empty">Tambahkan peserta dulu di tab <strong>Peserta</strong>.</p>
        <template v-else>
          <p class="mq-hint">
            Nomor dari panitia biasanya baru diberikan saat mau berangkat. Isi nomor awal dan urutannya; nomor berikutnya terisi otomatis.
            Wali baru melihatnya setelah Antum menekan <strong>Umumkan</strong>.
          </p>
          <ul v-if="sum.numbered" class="mq-numbers">
            <li v-for="r in rows" :key="r.santriId">
              <span class="mq-no">{{ r.pesertaNo ?? '–' }}</span>
              <span class="mq-name">{{ r.name }}</span>
            </li>
          </ul>
          <div class="mq-announce" :class="{ 'is-on': m.numbersAnnouncedAt }">
            <template v-if="m.numbersAnnouncedAt">
              <span>✓ Sudah tampil di portal wali sejak {{ timeLabel(m.numbersAnnouncedAt) }}</span>
              <button type="button" class="kg-btn kg-btn-sm" :disabled="busy" @click="announce(false)">Sembunyikan</button>
            </template>
            <template v-else>
              <span>Belum terlihat oleh wali.</span>
              <button type="button" class="kg-btn kg-btn-primary kg-btn-sm" :disabled="busy || !allNumbered" @click="announce(true)">Umumkan ke wali</button>
            </template>
          </div>
          <p v-if="!allNumbered && sum.numbered" class="kg-note is-warn">{{ rows.length - sum.numbered }} peserta belum bernomor (ditambahkan setelah penomoran). Tekan <strong>Atur ulang</strong>.</p>
        </template>
      </section>

      <!-- 3. scores -->
      <section id="mq-nilai" class="kg-panel mq-card">
        <div class="kg-card-top">
          <h2>Nilai</h2>
          <span v-if="d.scoring.open && rows.length" class="mq-count">{{ sum.complete }}/{{ rows.length }} lengkap</span>
        </div>

        <div v-if="!d.scoring.open" class="mq-locked">
          <span class="mq-lock" aria-hidden="true">🔒</span>
          <p>{{ d.scoring.reason }}</p>
          <button v-if="open && rows.length" type="button" class="kg-btn kg-btn-sm" :disabled="busy" @click="testDone(true)">Tes sudah selesai</button>
        </div>

        <template v-else>
          <p class="mq-hint">
            Tekan nama santri untuk mengisi nilai dari kertas penilaian. Lulus bila <strong>Program Inti ≥ {{ d.template.pass.min }}</strong>.
            Hasil <strong>belum terlihat wali</strong> sampai diumumkan.
          </p>
          <div v-if="sum.started" class="kg-tiles mq-tiles">
            <div class="kg-tile"><strong>{{ sum.passed }}</strong><span>lulus</span></div>
            <div class="kg-tile" :class="{ 'is-attn': sum.notPassed }"><strong>{{ sum.notPassed }}</strong><span>belum lulus</span></div>
            <div class="kg-tile"><strong>{{ rows.length - sum.complete }}</strong><span>belum lengkap</span></div>
          </div>
          <ul class="mq-score-list">
            <li v-for="r in rows" :key="r.santriId">
              <router-link :to="`${base}/${activityId}/nilai/${r.santriId}`" class="mq-score-row">
                <span class="mq-no">{{ r.pesertaNo ?? '–' }}</span>
                <span class="mq-score-main">
                  <strong>{{ r.name }}</strong>
                  <span class="mq-dots" :aria-label="`${r.doneCount} dari ${r.formCount} formulir terisi`">
                    <i v-for="f in d.template.forms" :key="f.id" :class="{ 'is-done': r.values[f.id] != null }" :title="f.label" />
                    <small>{{ r.doneCount }}/{{ r.formCount }}</small>
                  </span>
                </span>
                <span class="mq-score-side">
                  <template v-if="r.passed != null">
                    <strong>{{ r.values[d.template.pass.formId] }}</strong>
                    <span class="kg-pill" :class="r.passed ? 'is-ok' : 'is-warn'">{{ RESULT_LABEL[r.passed] }}</span>
                  </template>
                  <span v-else class="mq-todo">Isi nilai ›</span>
                </span>
              </router-link>
            </li>
          </ul>
          <button v-if="m.testDoneAt && !(m.testFrom && d.today >= m.testFrom) && !sum.started" type="button" class="mq-link" :disabled="busy" @click="testDone(false)">
            Batalkan "Tes selesai"
          </button>
        </template>
      </section>

      <!-- 4. announce the results -->
      <section id="mq-hasil" class="kg-panel mq-card">
        <div class="kg-card-top">
          <h2>Umumkan hasil</h2>
          <span v-if="m.resultsPublishedAt" class="kg-pill is-ok">Diumumkan</span>
        </div>

        <template v-if="!m.resultsPublishedAt">
          <p class="mq-hint">
            Setelah diumumkan: status santri menjadi <strong>Lulus / Belum lulus</strong> di portal wali, wali yang tertaut menerima WA berisi hasil dan
            link rincian nilai, dan Antum mendapat link untuk grup WA wali (hanya menampilkan santri yang lulus).
          </p>
          <p v-if="rows.length && incomplete.length" class="kg-note is-warn">Lengkapi nilai dulu: {{ incomplete.join(', ') }}.</p>
          <div v-if="m.scheduledPublishAt" class="mq-scheduled">
            <span class="mq-scheduled-icon" aria-hidden="true">⏰</span>
            <div>
              <strong>Dijadwalkan tayang ke wali</strong>
              <span>{{ longTime(m.scheduledPublishAt) }}<template v-if="m.scheduledByName"> · oleh {{ m.scheduledByName }}</template></span>
              <small>Sampai jam itu wali belum melihat apa pun. Nilai masih bisa dikoreksi; yang tayang adalah nilai terakhir.</small>
            </div>
          </div>
          <p v-if="m.scheduleError" class="kg-note is-danger" role="alert">Jadwal belum bisa dijalankan: {{ m.scheduleError }}</p>

          <div v-if="m.scheduledPublishAt && d.groupUrl" class="mq-linkbox mq-linkbox-early">
            <strong>Link grup WA wali (sudah bisa dibagikan)</strong>
            <small>Sebelum jam tayang halaman ini hanya menampilkan jadwalnya; tepat pada jamnya berganti menampilkan santri yang lulus.</small>
            <code>{{ d.groupUrl }}</code>
            <div class="mq-linkbox-actions">
              <button
                type="button"
                class="kg-btn kg-btn-primary kg-btn-sm"
                @click="copy(groupScheduledMessage(d.activity.title, d.groupUrl, longTime(m.scheduledPublishAt)), 'Pesan untuk grup disalin')"
              >
                Salin pesan grup
              </button>
              <button type="button" class="kg-btn kg-btn-sm" @click="copy(d.groupUrl, 'Link disalin')">Salin link</button>
              <a class="kg-btn kg-btn-sm" :href="d.groupUrl" target="_blank" rel="noopener">Buka</a>
            </div>
          </div>

          <div class="mq-announce-actions">
            <router-link
              v-if="rows.length && !incomplete.length"
              :to="`${base}/${activityId}/pratinjau`"
              class="kg-btn mq-wide"
            >
              👁 Pratinjau tampilan wali
            </router-link>
            <button type="button" class="kg-btn kg-btn-primary mq-wide" :disabled="busy || !open || !rows.length || incomplete.length > 0" @click="openSchedule">
              {{ m.scheduledPublishAt ? 'Ubah jadwal' : '⏰ Jadwalkan pengumuman' }}
            </button>
            <button type="button" class="kg-btn mq-wide" :disabled="busy || !open || !rows.length || incomplete.length > 0" @click="publish">
              Umumkan sekarang
            </button>
            <button v-if="m.scheduledPublishAt" type="button" class="mq-link is-danger" :disabled="busy" @click="cancelSchedule">Batalkan jadwal</button>
          </div>
        </template>

        <template v-else>
          <p class="mq-hint">Diumumkan {{ timeLabel(m.resultsPublishedAt) }}. Nilai yang diubah sekarang langsung terlihat wali.</p>

          <div class="mq-linkbox">
            <strong>Link untuk grup WA wali</strong>
            <small>Hanya menampilkan santri yang lulus. Tanpa login.</small>
            <code>{{ d.groupUrl }}</code>
            <div class="mq-linkbox-actions">
              <button type="button" class="kg-btn kg-btn-primary kg-btn-sm" @click="copy(groupMessage(d.activity.title, d.groupUrl), 'Pesan untuk grup disalin')">Salin pesan grup</button>
              <button type="button" class="kg-btn kg-btn-sm" @click="copy(d.groupUrl, 'Link disalin')">Salin link</button>
              <a class="kg-btn kg-btn-sm" :href="d.groupUrl" target="_blank" rel="noopener">Buka</a>
            </div>
          </div>

          <h3 class="mq-sub">Link pribadi per santri</h3>
          <p class="mq-hint">Berisi rincian nilai lengkap. Untuk wali yang belum tertaut, salin pesannya lalu kirim manual.</p>
          <ul class="mq-private">
            <li v-for="r in rows" :key="r.santriId">
              <span class="mq-no">{{ r.pesertaNo ?? '–' }}</span>
              <span class="mq-private-main">
                <strong>{{ r.name }}</strong>
                <small :class="{ 'is-warn': !r.waliCount || !r.resultToken }">{{ waLine(r) }}</small>
              </span>
              <span v-if="r.passed != null" class="kg-pill" :class="r.passed ? 'is-ok' : 'is-warn'">{{ RESULT_LABEL[r.passed] }}</span>
              <button
                v-if="r.resultToken"
                type="button"
                class="kg-btn kg-btn-sm"
                :aria-label="`Salin pesan untuk wali ${r.name}`"
                @click="copy(personalMessage(d.activity.title, r.name, r.passed, privateUrl(r)), `Pesan untuk wali ${r.name} disalin`)"
              >
                Salin
              </button>
            </li>
          </ul>

          <div class="mq-after">
            <button v-if="pendingCount" type="button" class="kg-btn kg-btn-primary" :disabled="busy || incomplete.length > 0" @click="publish">
              Umumkan untuk {{ pendingCount }} santri yang belum
            </button>
            <button type="button" class="mq-link" :disabled="busy" @click="renewGroup">Ganti link grup</button>
            <button v-if="!rows.some((r) => r.followUp)" type="button" class="mq-link is-danger" :disabled="busy" @click="unpublish">Tarik pengumuman</button>
          </div>
        </template>
      </section>

      <!-- 5. likes and the wali's comments on the result pages -->
      <section v-if="m.resultsPublishedAt || talk.total" id="mq-komentar" class="kg-panel mq-card">
        <div class="kg-card-top">
          <h2>Komentar & suka</h2>
          <span class="mq-count">♥ {{ talk.likes }} · {{ talk.total }} komentar<template v-if="newCount"> · <strong class="mq-new">{{ newCount }} baru</strong></template></span>
        </div>
        <p class="mq-hint">Wali berkomentar dari link pribadi; komentar tampil di halaman grup dan halaman pribadi. Balasan Antum dikirim juga lewat WA ke wali tersebut.</p>
        <details v-if="talk.likers?.length" class="mq-likers">
          <summary><span aria-hidden="true">♥</span> Yang menyukai ({{ talk.likers.length }})</summary>
          <ul>
            <li v-for="(l, i) in talk.likers" :key="i">
              <div class="mq-liker-head">
                <strong>{{ l.name }}</strong>
                <span v-if="LIKER_KIND[l.kind]" class="mq-liker-kind" :class="`is-${l.kind}`">{{ LIKER_KIND[l.kind] }}</span>
                <span v-if="l.flagged" class="kg-pill is-danger">⚠ Perlu dicek</span>
              </div>
              <small>{{ likerLine(l) }}</small>
            </li>
          </ul>
          <p class="mq-hint">Hanya terlihat guru Munaqosyah dan admin. Nama yang diketik sendiri tidak bisa dipastikan. Suka sebelum pencatatan nama tidak diketahui orangnya.</p>
        </details>

        <p v-if="!talk.comments.length" class="kg-empty">Belum ada komentar.</p>
        <ul class="mq-talk">
          <li v-for="c in talk.comments" :key="c.id">
            <div class="mq-talk-c" :class="{ 'is-staff': c.byStaff, 'is-new': isNew(c) }">
              <div class="mq-talk-head">
                <strong>{{ c.name }}</strong>
                <span v-if="c.flagged" class="kg-pill is-danger">⚠ Perlu dicek</span>
                <time>{{ timeLabel(c.createdAt) }}</time>
              </div>
              <p>{{ c.text }}</p>
              <div class="mq-talk-actions">
                <button type="button" class="mq-link" @click="openTalkReply(c.id)">Balas</button>
                <button type="button" class="mq-link is-danger" @click="removeTalk(c)">Hapus</button>
              </div>
            </div>
            <ul v-if="c.replies.length" class="mq-talk-replies">
              <li v-for="r in c.replies" :key="r.id" class="mq-talk-c" :class="{ 'is-staff': r.byStaff, 'is-new': isNew(r) }">
                <div class="mq-talk-head">
                  <strong>{{ r.name }}</strong>
                  <span v-if="r.flagged" class="kg-pill is-danger">⚠ Perlu dicek</span>
                  <time>{{ timeLabel(r.createdAt) }}</time>
                </div>
                <p><span v-if="r.replyToName" class="mq-to">@{{ r.replyToName }}</span> {{ r.text }}</p>
                <div class="mq-talk-actions">
                  <button type="button" class="mq-link" @click="openTalkReply(r.id, c.id)">Balas</button>
                  <button type="button" class="mq-link is-danger" @click="removeTalk(r)">Hapus</button>
                </div>
              </li>
            </ul>
            <form v-if="talkReply.thread === c.id" class="mq-talk-form" @submit.prevent="sendTalkReply">
              <textarea v-model="talkReply.text" class="kg-input" rows="2" maxlength="500" aria-label="Tulis balasan" placeholder="Tulis balasan…"></textarea>
              <div class="mq-talk-actions">
                <button type="button" class="mq-link" @click="talkReply.thread = null">Batal</button>
                <button type="submit" class="kg-btn kg-btn-primary kg-btn-sm" :disabled="busy || talkReply.text.trim().length < 2">Kirim balasan</button>
              </div>
            </form>
          </li>
        </ul>
      </section>

      <!-- 6. documents and what happens next -->
      <section v-if="m.resultsPublishedAt" id="mq-lanjut" class="kg-panel mq-card">
        <div class="kg-card-top">
          <h2>Dokumen & tindak lanjut</h2>
        </div>

        <div class="mq-follow">
          <template v-if="toPromote.length">
            <p>{{ toPromote.length }} santri lulus belum dinaikkan.</p>
            <button type="button" class="kg-btn kg-btn-primary mq-wide" :disabled="busy" @click="promote">Naikkan {{ toPromote.length }} santri ke Marhalah</button>
          </template>
          <p v-else-if="passedCount" class="mq-done">✓ Semua santri yang lulus sudah naik ke Marhalah.</p>

          <template v-if="toRetake.length">
            <p>{{ toRetake.length }} santri belum lulus: ikutkan ke munaqosyah berikutnya.</p>
            <template v-if="d.otherMunaqosyah.length">
              <label class="sr-only" for="mq-next">Munaqosyah berikutnya</label>
              <select id="mq-next" v-model="retakeTarget" class="kg-input">
                <option value="" disabled>Pilih munaqosyah berikutnya…</option>
                <option v-for="o in d.otherMunaqosyah" :key="o.id" :value="o.id">{{ o.title }}<template v-if="o.date"> · {{ o.date }}</template></option>
              </select>
              <button type="button" class="kg-btn kg-btn-primary mq-wide" :disabled="busy || !retakeTarget" @click="retake">Ikutkan {{ toRetake.length }} santri</button>
            </template>
            <p v-else class="kg-note is-warn">Belum ada munaqosyah berikutnya. Buat dulu di <router-link to="/dashboard/munaqosyah">menu Munaqosyah</router-link>, lalu kembali ke sini.</p>
          </template>
          <p v-else-if="notPassedCount" class="mq-done">✓ Semua santri yang belum lulus sudah diikutkan munaqosyah berikutnya.</p>
        </div>

        <h3 class="mq-sub">Foto SK asli & PDF hasil</h3>
        <p class="mq-hint">Foto SK dari panitia ikut dilampirkan di PDF "Laporan Hasil Munaqosyah" milik santri itu. PDF bisa diunduh wali dari link pribadinya.</p>
        <ul class="mq-private">
          <li v-for="r in rows" :key="r.santriId">
            <span class="mq-no">{{ r.pesertaNo ?? '–' }}</span>
            <span class="mq-private-main">
              <strong>{{ r.name }}</strong>
              <small>{{ followLine(r) }}</small>
            </span>
            <span class="mq-doc-actions">
              <template v-if="r.hasSk">
                <button type="button" class="kg-btn kg-btn-sm" @click="viewSk(r)">SK ✓</button>
              </template>
              <label v-else class="kg-btn kg-btn-sm mq-upload" :class="{ 'is-busy': uploading === r.santriId }">
                {{ uploading === r.santriId ? 'Mengunggah…' : '+ SK' }}
                <input type="file" accept="image/*" class="sr-only" :disabled="!!uploading" :aria-label="`Unggah foto SK ${r.name}`" @change="uploadSk(r, $event)" />
              </label>
              <a v-if="r.resultToken" class="kg-btn kg-btn-sm" :href="`/munaqosyah/hasil/${r.resultToken}/cetak`" target="_blank" rel="noopener">PDF</a>
            </span>
          </li>
        </ul>
      </section>

      <Teleport to="body">
        <div v-if="skView" class="kg-overlay" @click.self="skView = null">
          <section class="kg-sheet kg-sheet-lg" role="dialog" aria-modal="true" aria-labelledby="mq-sk-title">
            <header class="kg-sheet-head">
              <h3 id="mq-sk-title">SK · {{ skView.name }}</h3>
              <button type="button" class="kg-close" aria-label="Tutup" @click="skView = null">×</button>
            </header>
            <div class="kg-sheet-body">
              <p v-if="!skView.url" class="mq-hint">Memuat…</p>
              <img v-else :src="skView.url" alt="Foto SK" class="mq-sk-img" />
            </div>
            <footer class="kg-sheet-foot">
              <button type="button" class="kg-btn kg-btn-danger" :disabled="busy" @click="removeSk">Hapus foto</button>
              <button type="button" class="kg-btn" @click="skView = null">Tutup</button>
            </footer>
          </section>
        </div>
      </Teleport>
    </template>

    <!-- sheet: test details -->
    <Teleport to="body">
      <div v-if="setup" class="kg-overlay" @click.self="setup = null">
        <form class="kg-sheet" role="dialog" aria-modal="true" aria-labelledby="mq-setup-title" @submit.prevent="saveSetup">
          <header class="kg-sheet-head">
            <h3 id="mq-setup-title">Data tes</h3>
            <button type="button" class="kg-close" aria-label="Tutup" @click="setup = null">×</button>
          </header>
          <div class="kg-sheet-body">
            <div class="mq-two">
              <div class="kg-field">
                <label class="kg-label" for="mq-from">Tanggal tes</label>
                <input id="mq-from" v-model="setup.testFrom" type="date" class="kg-input" />
                <span v-if="fieldErrors.testFrom" class="kg-error">{{ fieldErrors.testFrom }}</span>
              </div>
              <div class="kg-field">
                <label class="kg-label" for="mq-to">Sampai (bila 2 hari)</label>
                <input id="mq-to" v-model="setup.testTo" type="date" class="kg-input" :min="setup.testFrom || undefined" />
                <span v-if="fieldErrors.testTo" class="kg-error">{{ fieldErrors.testTo }}</span>
              </div>
            </div>
            <p class="mq-hint">Nilai baru bisa diisi mulai tanggal tes.</p>
            <div class="kg-field">
              <label class="kg-label" for="mq-org">Penyelenggara</label>
              <input id="mq-org" v-model="setup.organizer" class="kg-input" maxlength="120" placeholder="Contoh: BMQ At-Tartil Kec. Gedangan" />
            </div>
            <div class="kg-field">
              <label class="kg-label" for="mq-place">Tempat tes</label>
              <input id="mq-place" v-model="setup.place" class="kg-input" maxlength="120" placeholder="Contoh: TPQ Ar Roisiyyah, Punggul" />
            </div>
            <div class="kg-field">
              <label class="kg-label" for="mq-sk">Nomor SK (bila sudah ada)</label>
              <input id="mq-sk" v-model="setup.skNumber" class="kg-input" maxlength="80" placeholder="Contoh: KKec/…/BMQ.AT/XI/'26" />
            </div>
            <p class="kg-sub">Tingkat: {{ d.levels[m.level] }}. Munaqosyah Diniyah (Marhalah) menyusul setelah formulirnya ada.</p>
            <p v-if="formError" class="kg-note is-danger" role="alert">{{ formError }}</p>
          </div>
          <footer class="kg-sheet-foot">
            <button type="button" class="kg-btn" @click="setup = null">Batal</button>
            <button type="submit" class="kg-btn kg-btn-primary" :disabled="busy">{{ busy ? 'Menyimpan…' : 'Simpan' }}</button>
          </footer>
        </form>
      </div>
    </Teleport>

    <!-- sheet: schedule the announcement -->
    <Teleport to="body">
      <div v-if="sched" class="kg-overlay" @click.self="sched = null">
        <form class="kg-sheet" role="dialog" aria-modal="true" aria-labelledby="mq-sched-title" @submit.prevent="saveSchedule">
          <header class="kg-sheet-head">
            <h3 id="mq-sched-title">Jadwalkan pengumuman</h3>
            <button type="button" class="kg-close" aria-label="Tutup" @click="sched = null">×</button>
          </header>
          <div class="kg-sheet-body">
            <div class="kg-field">
              <label class="kg-label" for="mq-sched-at">Tayang ke wali pada</label>
              <input id="mq-sched-at" v-model="sched.at" type="datetime-local" class="kg-input" :min="sched.min" required />
              <span v-if="fieldErrors.at" class="kg-error">{{ fieldErrors.at }}</span>
            </div>
            <div class="mq-sort">
              <button v-for="q in quickTimes" :key="q.label" type="button" class="kg-chip" @click="sched.at = q.value">{{ q.label }}</button>
            </div>
            <p v-if="quietWarn" class="kg-note is-warn">Jam 21.00–06.30: halaman hasil tayang tepat waktu, tetapi WA ke wali ditahan sampai pukul 06.30.</p>
            <p class="mq-hint">
              Setelah disimpan, Antum (dan pembuat kegiatan) langsung menerima <strong>WA pratinjau</strong> berisi ringkasan hasil dan link pratinjau.
              Wali baru melihat hasil dan menerima WA pada jam yang dipilih.
            </p>
            <p v-if="formError" class="kg-note is-danger" role="alert">{{ formError }}</p>
          </div>
          <footer class="kg-sheet-foot">
            <button type="button" class="kg-btn" @click="sched = null">Batal</button>
            <button type="submit" class="kg-btn kg-btn-primary" :disabled="busy || !sched.at">{{ busy ? 'Menyimpan…' : 'Simpan jadwal' }}</button>
          </footer>
        </form>
      </div>
    </Teleport>

    <!-- sheet: numbers -->
    <Teleport to="body">
      <div v-if="numbers" class="kg-overlay" @click.self="numbers = null">
        <form class="kg-sheet" role="dialog" aria-modal="true" aria-labelledby="mq-num-title" @submit.prevent="saveNumbers">
          <header class="kg-sheet-head">
            <h3 id="mq-num-title">Nomor peserta</h3>
            <button type="button" class="kg-close" aria-label="Tutup" @click="numbers = null">×</button>
          </header>
          <div class="kg-sheet-body">
            <div class="kg-field">
              <label class="kg-label" for="mq-start">Nomor peserta pertama</label>
              <input id="mq-start" v-model.number="numbers.start" type="number" inputmode="numeric" min="1" max="99999" class="kg-input mq-start" placeholder="Contoh: 290" required />
              <span v-if="fieldErrors.startNumber" class="kg-error">{{ fieldErrors.startNumber }}</span>
            </div>
            <div class="mq-sort">
              <span class="kg-label">Urutan</span>
              <button type="button" class="kg-chip" @click="sortBy('name')">Urut nama</button>
              <button type="button" class="kg-chip" @click="sortBy('jilid')">Urut jilid</button>
            </div>
            <ol class="mq-order">
              <li v-for="(r, i) in numbers.order" :key="r.santriId">
                <span class="mq-no">{{ Number.isInteger(numbers.start) && numbers.start > 0 ? numbers.start + i : '–' }}</span>
                <span class="mq-name">{{ r.name }}</span>
                <span class="mq-move">
                  <button type="button" class="kg-btn kg-btn-sm" :disabled="i === 0" :aria-label="`Naikkan ${r.name}`" @click="move(i, -1)">↑</button>
                  <button type="button" class="kg-btn kg-btn-sm" :disabled="i === numbers.order.length - 1" :aria-label="`Turunkan ${r.name}`" @click="move(i, 1)">↓</button>
                </span>
              </li>
            </ol>
            <p v-if="formError" class="kg-note is-danger" role="alert">{{ formError }}</p>
          </div>
          <footer class="kg-sheet-foot">
            <button v-if="sum.numbered" type="button" class="kg-btn" :disabled="busy" @click="clearNumbers">Hapus nomor</button>
            <button type="submit" class="kg-btn kg-btn-primary" :disabled="busy">{{ busy ? 'Menyimpan…' : 'Simpan nomor' }}</button>
          </footer>
        </form>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import api from '@/services/api'
import PageSkeleton from '@/components/PageSkeleton.vue'
import { useDialog } from '@/composables/useDialog'
import { useToast } from '@/composables/useToast'
import { RESULT_LABEL, testDaysLabel, copyText, groupMessage, groupScheduledMessage, personalMessage } from '@/utils/munaqosyah'
import { compressGalleryPhoto } from '@/utils/galleryMedia'
import './munaqosyah.css'

const props = defineProps({
  activityId: { type: String, required: true },
  base: { type: String, default: '/dashboard/munaqosyah' },
})

const { ask } = useDialog()
const toast = useToast()
const loading = ref(true)
const loadError = ref('')
const d = ref(null)
const busy = ref(false)
const setup = ref(null)
const numbers = ref(null)
const formError = ref('')
const fieldErrors = ref({})

const m = computed(() => d.value?.munaq || {})
const rows = computed(() => d.value?.participants || [])
const sum = computed(() => d.value?.summary || {})
const open = computed(() => d.value?.activity.status === 'open')
const allNumbered = computed(() => rows.value.length > 0 && rows.value.every((r) => r.pesertaNo != null))

const steps = computed(() => {
  if (!d.value) return []
  const n = rows.value.length
  const s = sum.value
  const scoring = d.value.scoring.open
  return [
    { key: 'persiapan', label: 'Persiapan', state: n ? 'done' : 'now', hint: `${n} peserta`, target: null },
    {
      key: 'nomor',
      label: 'Nomor peserta',
      state: m.value.numbersAnnouncedAt ? 'done' : n ? 'now' : 'todo',
      hint: m.value.numbersAnnouncedAt ? 'Diumumkan' : s.numbered ? `${s.numbered}/${n} · belum diumumkan` : 'Belum diatur',
      target: 'mq-nomor',
    },
    { key: 'tes', label: 'Hari tes', state: scoring ? 'done' : m.value.testFrom ? 'now' : 'todo', hint: testDaysLabel(m.value.testFrom, m.value.testTo) || 'Tanggal belum diisi', target: 'mq-tes' },
    {
      key: 'nilai',
      label: 'Input nilai',
      state: !scoring ? 'locked' : n && s.complete === n ? 'done' : 'now',
      hint: !scoring ? 'Terkunci sampai tes' : `${s.complete}/${n} lengkap`,
      target: 'mq-nilai',
    },
    {
      key: 'umumkan',
      label: 'Umumkan hasil',
      state: m.value.resultsPublishedAt ? 'done' : n && s.complete === n ? 'now' : 'todo',
      hint: m.value.resultsPublishedAt
        ? 'Diumumkan'
        : m.value.scheduledPublishAt
          ? `Terjadwal ${new Date(m.value.scheduledPublishAt).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })}`
          : 'Setelah nilai lengkap',
      target: 'mq-hasil',
    },
    {
      key: 'lanjut',
      label: 'Tindak lanjut',
      state: !m.value.resultsPublishedAt ? 'todo' : rows.value.every((r) => r.followUp) ? 'done' : 'now',
      hint: !m.value.resultsPublishedAt ? 'Setelah diumumkan' : `${rows.value.filter((r) => r.followUp).length}/${n} selesai`,
      target: m.value.resultsPublishedAt ? 'mq-lanjut' : null,
    },
  ]
})

async function load() {
  loadError.value = ''
  try {
    const { data } = await api.get(`/munaqosyah/${props.activityId}`, { cache: false })
    d.value = data
  } catch (err) {
    loadError.value = err.response?.data?.error || 'Munaqosyah belum bisa dimuat.'
  } finally {
    loading.value = false
  }
}

function jump(id) {
  if (!id) return
  nextTick(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
}

function timeLabel(iso) {
  return new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })
}

async function run(fn, okText) {
  busy.value = true
  formError.value = ''
  fieldErrors.value = {}
  try {
    const { data } = await fn()
    d.value = data
    if (okText) toast.success(okText)
    return true
  } catch (err) {
    fieldErrors.value = err.response?.data?.fields || {}
    formError.value = err.response?.data?.error || 'Belum tersimpan. Coba lagi.'
    if (!setup.value && !numbers.value) toast.error(formError.value)
    return false
  } finally {
    busy.value = false
  }
}

function openSetup() {
  formError.value = ''
  fieldErrors.value = {}
  setup.value = { testFrom: m.value.testFrom, testTo: m.value.testTo, organizer: m.value.organizer, place: m.value.place, skNumber: m.value.skNumber }
}

async function saveSetup() {
  if (await run(() => api.put(`/munaqosyah/${props.activityId}/setup`, setup.value), 'Data tes tersimpan')) setup.value = null
}

function openNumbers() {
  formError.value = ''
  fieldErrors.value = {}
  const first = rows.value.find((r) => r.pesertaNo != null)?.pesertaNo
  numbers.value = { start: first ?? null, order: rows.value.map((r) => ({ santriId: r.santriId, name: r.name, classId: r.classId })) }
}

function move(i, step) {
  const list = numbers.value.order
  const [item] = list.splice(i, 1)
  list.splice(i + step, 0, item)
}

function sortBy(kind) {
  const byName = (a, b) => a.name.localeCompare(b.name)
  numbers.value.order.sort(kind === 'name' ? byName : (a, b) => String(a.classId).localeCompare(String(b.classId), undefined, { numeric: true }) || byName(a, b))
}

async function saveNumbers() {
  if (m.value.numbersAnnouncedAt && !(await ask({ title: 'Ubah nomor?', message: 'Nomor sudah diumumkan. Wali akan langsung melihat nomor yang baru.', confirmText: 'Ya, ubah' }))) return
  const payload = { startNumber: numbers.value.start, order: numbers.value.order.map((r) => r.santriId) }
  if (await run(() => api.put(`/munaqosyah/${props.activityId}/numbers`, payload), 'Nomor peserta tersimpan')) numbers.value = null
}

async function clearNumbers() {
  if (!(await ask({ title: 'Hapus semua nomor?', message: m.value.numbersAnnouncedAt ? 'Nomor juga hilang dari portal wali.' : 'Nomor bisa diatur lagi kapan saja.', tone: 'danger', confirmText: 'Hapus' }))) return
  if (m.value.numbersAnnouncedAt) await run(() => api.post(`/munaqosyah/${props.activityId}/numbers/announce`, { on: false }))
  if (await run(() => api.put(`/munaqosyah/${props.activityId}/numbers`, { startNumber: null }), 'Nomor dihapus')) numbers.value = null
}

async function announce(on) {
  const ok = await ask(
    on
      ? { title: 'Umumkan nomor peserta?', message: 'Nomor tampil di portal wali (Kegiatan ananda). Bisa disembunyikan lagi.', confirmText: 'Umumkan' }
      : { title: 'Sembunyikan nomor?', message: 'Nomor tidak lagi terlihat di portal wali.', confirmText: 'Sembunyikan' },
  )
  if (ok) await run(() => api.post(`/munaqosyah/${props.activityId}/numbers/announce`, { on }), on ? 'Nomor diumumkan' : 'Nomor disembunyikan')
}

async function testDone(on) {
  if (on && !(await ask({ title: 'Tes sudah selesai?', message: 'Input nilai dibuka sekarang, sebelum tanggal tes.', confirmText: 'Ya, buka input nilai' }))) return
  await run(() => api.post(`/munaqosyah/${props.activityId}/test-done`, { on }), on ? 'Input nilai dibuka' : '')
}

/* ---- announce the results */
const incomplete = computed(() => rows.value.filter((r) => !r.complete).map((r) => r.name))
// santri still to be announced: added later (no link yet) or a wali linked after the WhatsApp went out
const pendingCount = computed(() => rows.value.filter((r) => !r.resultToken || (r.waliCount && !r.notifiedAt)).length)
const privateUrl = (r) => `${d.value.siteUrl}/munaqosyah/hasil/${r.resultToken}`

function waLine(r) {
  if (!r.resultToken) return 'Belum diumumkan'
  if (!r.waliCount) return 'Wali belum tertaut: salin & kirim manual'
  if (!r.notifiedAt) return 'Wali baru tertaut: belum dikirim WA'
  return `WA ke ${r.waliCount} nomor wali`
}

async function copy(text, okText) {
  if (await copyText(text)) toast.success(okText)
  else toast.error('Gagal menyalin.')
}

async function publish() {
  const target = rows.value.filter((r) => !r.notifiedAt)
  const linked = target.filter((r) => r.waliCount).length
  const ok = await ask({
    title: m.value.resultsPublishedAt ? 'Umumkan untuk santri yang belum?' : 'Umumkan hasil munaqosyah?',
    message:
      `${linked} santri punya wali tertaut dan akan dikirimi WA (2 menit lagi; pukul 21.00–06.30 ditahan sampai pagi).` +
      (target.length - linked ? ` ${target.length - linked} santri belum tertaut: salin pesannya nanti.` : '') +
      ' Pengumuman bisa ditarik kembali.',
    confirmText: 'Umumkan',
  })
  if (!ok) return
  busy.value = true
  try {
    const { data } = await api.post(`/munaqosyah/${props.activityId}/publish`, {})
    d.value = data
    toast.success(data.wa?.queued ? `Hasil diumumkan. ${data.wa.queued} pesan WA diantrekan.` : 'Hasil diumumkan.')
  } catch (err) {
    toast.error(err.response?.data?.error || 'Belum bisa diumumkan.')
  } finally {
    busy.value = false
  }
}

async function unpublish() {
  const ok = await ask({
    title: 'Tarik pengumuman?',
    message: 'Status santri kembali "Terdaftar", halaman hasil menampilkan "belum diumumkan", dan WA yang belum terkirim dibatalkan. WA yang sudah terkirim tidak bisa ditarik.',
    tone: 'danger',
    confirmText: 'Tarik',
  })
  if (ok) await run(() => api.post(`/munaqosyah/${props.activityId}/unpublish`), 'Pengumuman ditarik')
}

async function renewGroup() {
  const ok = await ask({ title: 'Ganti link grup?', message: 'Link lama berhenti berfungsi. Bagikan link yang baru ke grup.', confirmText: 'Ganti link' })
  if (ok) await run(() => api.post(`/munaqosyah/${props.activityId}/links/renew`, {}), 'Link grup diganti')
}

/* ---- likes and comments */
const LIKER_KIND = { link_pribadi: 'Link pribadi', akun: 'Sedang login', diketik: 'Nama diketik', pengunjung: 'Tanpa nama' }
function likerLine(l) {
  return [
    l.also ? `menulis "${l.also}"` : '',
    l.from === 'santri' ? 'dari link pribadi' : l.from === 'kegiatan' ? 'dari link grup' : '',
    l.device,
    l.place ? `sekitar ${l.place}` : '',
    l.at ? timeLabel(l.at) : '',
  ]
    .filter(Boolean)
    .join(' · ')
}
const talk = ref({ likes: 0, total: 0, comments: [] })
const talkReply = ref({ thread: null, target: null, text: '' })
const SEEN_KEY = () => `tpq.munaqosyah.commentsSeen.${props.activityId}`
const seenAt = ref(Number(localStorage.getItem(SEEN_KEY()) || 0))
const isNew = (c) => !c.byStaff && new Date(c.createdAt).getTime() > seenAt.value
const newCount = computed(() => talk.value.comments.flatMap((c) => [c, ...c.replies]).filter(isNew).length)

async function loadTalk() {
  try {
    const { data } = await api.get(`/munaqosyah/${props.activityId}/comments`, { cache: false })
    talk.value = data
    // what is on screen now counts as read next time
    localStorage.setItem(SEEN_KEY(), String(Date.now()))
  } catch {
    /* the panel still works without it */
  }
}
function openTalkReply(targetId, threadId = targetId) {
  talkReply.value = { thread: threadId, target: targetId, text: '' }
}
async function sendTalkReply() {
  busy.value = true
  try {
    const { data } = await api.post(`/munaqosyah/${props.activityId}/comments/${talkReply.value.target}/replies`, { text: talkReply.value.text })
    talk.value = data
    talkReply.value = { thread: null, target: null, text: '' }
    toast.success(data.notified ? 'Balasan terkirim, wali juga diberi tahu lewat WA.' : 'Balasan terkirim.')
  } catch (err) {
    toast.error(err.response?.data?.error || 'Balasan belum terkirim.')
  } finally {
    busy.value = false
  }
}
async function removeTalk(c) {
  if (!(await ask({ title: 'Hapus komentar ini?', message: 'Balasan di bawahnya ikut terhapus.', tone: 'danger', confirmText: 'Hapus' }))) return
  try {
    const { data } = await api.delete(`/munaqosyah/${props.activityId}/comments/${c.id}`)
    talk.value = data
  } catch (err) {
    toast.error(err.response?.data?.error || 'Belum bisa dihapus.')
  }
}

/* ---- scheduled announcement */
const sched = ref(null)
// "YYYY-MM-DDTHH:mm" in WIB for <input type="datetime-local"> (the TPQ's clock, whatever the phone's zone)
const wibInput = (d) => new Date(d.getTime() + 7 * 3600 * 1000).toISOString().slice(0, 16)
const fromWibInput = (v) => new Date(`${v}:00+07:00`)
const longTime = (iso) =>
  new Date(iso).toLocaleString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }) + ' WIB'
const quickTimes = computed(() => {
  const today = wibInput(new Date()).slice(0, 10)
  const tomorrow = wibInput(new Date(Date.now() + 24 * 3600 * 1000)).slice(0, 10)
  const list = [
    { label: 'Hari ini 16.00', value: `${today}T16:00` },
    { label: 'Hari ini 19.30', value: `${today}T19:30` },
    { label: 'Besok 07.00', value: `${tomorrow}T07:00` },
    { label: 'Besok 16.00', value: `${tomorrow}T16:00` },
  ]
  return list.filter((q) => fromWibInput(q.value).getTime() > Date.now() + 5 * 60 * 1000)
})
const quietWarn = computed(() => {
  const t = sched.value?.at?.slice(11, 16)
  return !!t && (t >= '21:00' || t < '06:30')
})

function openSchedule() {
  formError.value = ''
  fieldErrors.value = {}
  const cur = m.value.scheduledPublishAt ? wibInput(new Date(m.value.scheduledPublishAt)) : ''
  sched.value = { at: cur || quickTimes.value[0]?.value || '', min: wibInput(new Date(Date.now() + 6 * 60 * 1000)) }
}

async function saveSchedule() {
  busy.value = true
  formError.value = ''
  fieldErrors.value = {}
  try {
    const { data } = await api.post(`/munaqosyah/${props.activityId}/schedule`, { at: fromWibInput(sched.value.at).toISOString() })
    d.value = data
    sched.value = null
    toast.success(data.previewSent ? 'Dijadwalkan. Pratinjau dikirim ke WA Antum.' : 'Dijadwalkan. (WA pratinjau tidak dikirim: nomor WA Antum belum aktif di Notifikasi WA.)')
  } catch (err) {
    fieldErrors.value = err.response?.data?.fields || {}
    formError.value = err.response?.data?.error || 'Jadwal belum tersimpan.'
  } finally {
    busy.value = false
  }
}

async function cancelSchedule() {
  if (!(await ask({ title: 'Batalkan jadwal?', message: 'Hasil tidak akan tayang otomatis. Antum bisa menjadwalkan lagi atau mengumumkan sekarang.', tone: 'danger', confirmText: 'Batalkan jadwal' }))) return
  await run(() => api.post(`/munaqosyah/${props.activityId}/schedule`, { on: false }), 'Jadwal dibatalkan')
}

/* ---- documents and follow-up */
const toPromote = computed(() => rows.value.filter((r) => r.status === 'lulus' && !r.followUp))
const toRetake = computed(() => rows.value.filter((r) => r.status === 'tidak_lulus' && !r.followUp))
const passedCount = computed(() => rows.value.filter((r) => r.status === 'lulus').length)
const notPassedCount = computed(() => rows.value.filter((r) => r.status === 'tidak_lulus').length)
const retakeTarget = ref('')
const uploading = ref('')
const skView = ref(null)

function followLine(r) {
  const f = r.followUp
  if (f?.kind === 'naik') return `Naik ke Marhalah · ${timeLabel(f.at)}`
  if (f?.kind === 'ulang') return `Ikut: ${f.targetTitle}`
  return r.status === 'lulus' ? 'Lulus · belum dinaikkan' : 'Belum lulus · belum diikutkan'
}

async function promote() {
  const ok = await ask({
    title: `Naikkan ${toPromote.value.length} santri ke Marhalah?`,
    message: `${toPromote.value.map((r) => r.name).join(', ')} pindah ke Marhalah dan tercatat di riwayat jilid.`,
    confirmText: 'Naikkan',
  })
  if (!ok) return
  busy.value = true
  try {
    const { data } = await api.post(`/munaqosyah/${props.activityId}/promote`, {})
    d.value = data
    toast.success(`${data.moved.length} santri naik ke Marhalah.` + (data.skipped.length ? ` Dilewati (jilid sudah berubah / tidak aktif): ${data.skipped.join(', ')}.` : ''))
  } catch (err) {
    toast.error(err.response?.data?.error || 'Belum bisa dinaikkan.')
  } finally {
    busy.value = false
  }
}

async function retake() {
  const target = d.value.otherMunaqosyah.find((o) => o.id === retakeTarget.value)
  const ok = await ask({ title: 'Ikutkan munaqosyah berikutnya?', message: `${toRetake.value.map((r) => r.name).join(', ')} ditambahkan sebagai peserta "${target?.title}".`, confirmText: 'Ikutkan' })
  if (!ok) return
  busy.value = true
  try {
    const { data } = await api.post(`/munaqosyah/${props.activityId}/retake`, { targetActivityId: retakeTarget.value })
    d.value = data
    toast.success(`${data.added.length} santri diikutkan ke ${target?.title}.`)
  } catch (err) {
    toast.error(err.response?.data?.error || 'Belum bisa diikutkan.')
  } finally {
    busy.value = false
  }
}

async function uploadSk(r, event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  uploading.value = r.santriId
  try {
    const photo = await compressGalleryPhoto(file)
    const { data } = await api.put(`/munaqosyah/${props.activityId}/sk/${r.santriId}`, { dataBase64: photo.dataBase64 })
    d.value = data
    toast.success(`Foto SK ${r.name} tersimpan.`)
  } catch (err) {
    toast.error(err.response?.data?.error || err.message || 'Foto belum tersimpan.')
  } finally {
    uploading.value = ''
  }
}

async function viewSk(r) {
  skView.value = { santriId: r.santriId, name: r.name, url: '' }
  try {
    const { data } = await api.get(`/munaqosyah/${props.activityId}/sk/${r.santriId}`, { cache: false })
    if (skView.value?.santriId === r.santriId) skView.value.url = data.dataUrl
  } catch (err) {
    toast.error(err.response?.data?.error || 'Foto belum bisa dibuka.')
    skView.value = null
  }
}

async function removeSk() {
  if (!(await ask({ title: 'Hapus foto SK?', message: 'Foto tidak lagi terlampir di PDF.', tone: 'danger', confirmText: 'Hapus' }))) return
  if (await run(() => api.delete(`/munaqosyah/${props.activityId}/sk/${skView.value.santriId}`), 'Foto SK dihapus')) skView.value = null
}

onMounted(() => {
  load()
  loadTalk()
})
defineExpose({ reload: () => Promise.all([load(), loadTalk()]) })
</script>
