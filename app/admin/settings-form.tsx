import type { Settings } from '@/lib/types';
import { saveSettings } from './actions';
import styles from './settings-form.module.css';

type Field = {
    key: keyof Settings;
    label: string;
    multiline?: boolean;
    wide?: boolean;
    hint?: string;
};

type Section = {
    title: string;
    description: string;
    fields: Field[];
};

const sections: Section[] = [
    {
        title: 'Cô dâu và chú rể',
        description: 'Tên hiển thị và thông tin hai bên gia đình.',
        fields: [
            { key: 'groom', label: 'Tên chú rể' },
            { key: 'bride', label: 'Tên cô dâu' },
            { key: 'groom_family', label: 'Thông tin nhà trai', multiline: true },
            { key: 'bride_family', label: 'Thông tin nhà gái', multiline: true },
        ],
    },
    {
        title: 'Thông tin lễ cưới',
        description: 'Thông tin lễ thành hôn và ngày âm lịch tương ứng.',
        fields: [
            { key: 'ceremony_title', label: 'Tên lễ cưới' },
            { key: 'ceremony_time', label: 'Ngày giờ lễ cưới' },
            { key: 'ceremony_address', label: 'Địa chỉ lễ cưới', wide: true },
        ],
    },
    {
        title: 'Thông tin tiệc cưới',
        description: 'Ngày giờ khai tiệc, lịch tháng và địa điểm tổ chức.',
        fields: [
            { key: 'reception_time', label: 'Ngày giờ tiệc cưới' },
            { key: 'reception_address', label: 'Tên và địa chỉ nơi đãi tiệc' },
        ],
    },
    {
        title: 'Bản đồ và chỉ đường',
        description: 'Đường dẫn Google Maps cho khách mời.',
        fields: [
            { key: 'map_url', label: 'Link chỉ đường Google Maps', wide: true },
            { key: 'map_embed_url', label: 'URL nhúng Google Maps', wide: true, hint: 'Chỉ nhập URL trong thuộc tính src của iframe, không nhập cả đoạn HTML.' },
        ],
    },
    {
        title: 'Ảnh cưới và nhạc nền',
        description: 'Ảnh bìa, album Flickr và nhạc phát khi mở thiệp.',
        fields: [
            { key: 'cover_url', label: 'URL ảnh bìa', wide: true, hint: 'Sử dụng URL ảnh trực tiếp.' },
            { key: 'album_url', label: 'Link album Flickr', wide: true },
            { key: 'music_url', label: 'URL nhạc nền', wide: true },
        ],
    },
    {
        title: 'Hộp quà mừng',
        description: 'Thông tin ngân hàng và mã QR của hai bạn.',
        fields: [
            { key: 'groom_qr_url', label: 'URL ảnh QR chú rể' },
            { key: 'bride_qr_url', label: 'URL ảnh QR cô dâu' },
            { key: 'groom_bank_info', label: 'Ngân hàng / chủ tài khoản chú rể', multiline: true },
            { key: 'bride_bank_info', label: 'Ngân hàng / chủ tài khoản cô dâu', multiline: true },
        ],
    },
    {
        title: 'Lời cảm ơn',
        description: 'Nội dung hiển thị cuối thiệp cưới.',
        fields: [{ key: 'message', label: 'Lời cảm ơn', multiline: true, wide: true }],
    },
];

export default function SettingsForm({ settings }: { settings: Settings }) {
    return (
        <section className="admin-panel">
            <h2>Thông tin đám cưới</h2>
            <p className={styles.intro}>Cập nhật từng nhóm thông tin bên dưới. Ngày giờ được nhập theo giờ Việt Nam.</p>
            <form action={saveSettings} className={`form ${styles.form}`}>
                {sections.map((section, index) => (
                    <fieldset className={styles.section} key={section.title}>
                        <legend className={styles.legend}>
                            <span className={styles.number}>{String(index + 1).padStart(2, '0')}</span>
                            {section.title}
                        </legend>
                        <p className={styles.description}>{section.description}</p>
                        <div className={styles.fields}>
                            {section.fields.map(({ key, label, multiline, wide, hint }) => (
                                <label key={key} className={wide ? styles.wide : undefined}>
                                    <span>{label}{key === 'groom' || key === 'bride' ? ' *' : ''}</span>
                                    {multiline ? (
                                        <textarea name={key} defaultValue={settings[key]} />
                                    ) : (
                                        <input
                                            name={key}
                                            type={key.endsWith('_time') ? 'datetime-local' : key.endsWith('_url') ? 'url' : 'text'}
                                            defaultValue={settings[key]}
                                            required={key === 'groom' || key === 'bride'}
                                        />
                                    )}
                                    {hint && <small className={styles.hint}>{hint}</small>}
                                </label>
                            ))}
                        </div>
                    </fieldset>
                ))}
                <div className={styles.footer}>
                    <span>Thay đổi chỉ được áp dụng sau khi lưu.</span>
                    <button className="primary" type="submit">Lưu toàn bộ thông tin</button>
                </div>
            </form>
        </section>
    );
}
