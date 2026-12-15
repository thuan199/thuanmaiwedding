export const languages = [['vi','Tiếng Việt'],['en','English'],['zh-TW','繁體中文'],['zh-CN','简体中文']] as const;
export type Language = typeof languages[number][0];
const rows = {
 language:['Ngôn ngữ','Language','語言','语言'],
 guest:['Quý khách','Dear guest','貴賓','贵宾'],
 invite:['Trân trọng kính mời','You are cordially invited','誠摯邀請','诚挚邀请'],
 open:['Mở thiệp','Open invitation','開啟喜帖','打开喜帖'],
 datePending:['Ngày cưới sẽ được cập nhật','Wedding date to be announced','婚禮日期待公布','婚礼日期待公布'],
 pending:['Sẽ cập nhật','To be announced','待公布','待公布'],
 days:['Ngày','Days','天','天'], hours:['Giờ','Hours','小時','小时'], minutes:['Phút','Minutes','分鐘','分钟'], seconds:['Giây','Seconds','秒','秒'],
 groom:['CHÚ RỂ','GROOM','新郎','新郎'], bride:['CÔ DÂU','BRIDE','新娘','新娘'],
 portrait:['Ảnh cưới cô dâu và chú rể','Wedding portrait of the couple','新郎與新娘的婚紗照','新郎与新娘的婚纱照'],
 portraitPending:['Ảnh cưới sẽ được cập nhật','Wedding photos coming soon','婚紗照即將更新','婚纱照即将更新'],
 attendees:['Số người tham dự','Number of attendees','出席人數','出席人数'],
 yes:['Sẽ tham dự','Will attend','將出席','将出席'], no:['Không thể tham dự','Unable to attend','無法出席','无法出席'],
 awaiting:['Mong nhận được phản hồi của bạn.','We look forward to your reply.','期待您的回覆。','期待您的回复。'],
 confirmed:['Bạn đã xác nhận tham dự.','You have confirmed your attendance.','您已確認出席。','您已确认出席。'],
 declined:['Bạn đã xác nhận không tham dự.','You have declined the invitation.','您已確認無法出席。','您已确认无法出席。'],
 saved:['Cảm ơn bạn! Phản hồi đã được lưu.','Thank you! Your response has been saved.','謝謝您！已儲存您的回覆。','谢谢您！已保存您的回复。'],
 failed:['Chưa lưu được phản hồi. Vui lòng thử lại.','Could not save your response. Please try again.','無法儲存回覆，請再試一次。','无法保存回复，请再试一次。'],
 privateLink:['Vui lòng sử dụng đường dẫn thiệp riêng để xác nhận.','Please use your personal invitation link to RSVP.','請使用您的專屬喜帖連結回覆。','请使用您的专属喜帖链接回复。'],
 ceremony:['Thông tin lễ cưới','Wedding ceremony','婚禮資訊','婚礼信息'],
 groomFamily:['NHÀ TRAI','GROOM’S FAMILY','男方家屬','男方家属'], brideFamily:['NHÀ GÁI','BRIDE’S FAMILY','女方家屬','女方家属'],
 announce:['Hai gia đình trân trọng báo tin lễ thành hôn của con chúng tôi','Our two families are delighted to announce the wedding of our children','兩家謹此敬告小兒與小女的結婚喜訊','两家谨此敬告小儿与小女的结婚喜讯'],
 ceremonyAt:['Vào lúc','At','時間：','时间：'],
 ceremonyTitle:['Lễ thành hôn','Wedding ceremony','結婚典禮','结婚典礼'],
 brideCeremonyTitle:['Lễ Vu Quy','Wedding ceremony at the bride’s home','女方出閣儀式','女方出阁仪式'],
 album:['Album ảnh','Photo album','婚紗相簿','婚纱相册'], photo:['Ảnh cưới','Wedding photo','婚紗照','婚纱照'],
 previous:['Ảnh trước','Previous photo','上一張照片','上一张照片'], next:['Ảnh tiếp','Next photo','下一張照片','下一张照片'],
 albumPending:['Album ảnh sẽ được cập nhật.','Photo album coming soon.','婚紗相簿即將更新。','婚纱相册即将更新。'],
 flickr:['Xem album Flickr','View Flickr album','查看 Flickr 相簿','查看 Flickr 相册'],
 reception:['Thông tin tiệc cưới','Wedding reception','婚宴資訊','婚宴信息'],
 receptionTime:['Tiệc cưới sẽ diễn ra vào lúc','The wedding reception begins at','婚宴開始時間','婚宴开始时间'],
 countdown:['Cùng đếm ngược','Counting down together','婚禮倒數','婚礼倒计时'],
 venue:['Tiệc cưới sẽ tổ chức tại','Wedding reception venue','婚宴地點','婚宴地点'],
 map:['Bản đồ địa điểm cưới','Wedding venue map','婚宴地圖','婚宴地图'],
 venuePending:['Địa điểm sẽ được cập nhật','Venue to be announced','地點待公布','地点待公布'],
 directions:['Chỉ đường Google Maps','Directions on Google Maps','Google 地圖導航','Google 地图导航'],
 message:['Sự hiện diện của quý khách là niềm vinh hạnh của gia đình chúng tôi.','Your presence would be an honor to our families.','您的蒞臨是我們兩家人的榮幸。','您的莅临是我们两家人的荣幸。'],
 mute:['Tắt nhạc','Mute music','關閉音樂','关闭音乐'], unmute:['Bật nhạc','Play music','播放音樂','播放音乐'], close:['Đóng','Close','關閉','关闭']
} as const;
export type TextKey = keyof typeof rows;
export function translate(language:Language,key:TextKey):string {return rows[key][languages.findIndex(([code])=>code===language)] ?? rows[key][0];}
export function isLanguage(value:unknown):value is Language {return languages.some(([code])=>code===value);}
