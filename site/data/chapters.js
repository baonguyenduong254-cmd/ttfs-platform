// Canonical Preview Chapters — Bầu Trời Hai Mặt (The Two Faces Sky) by Dokutah W.S
// Replace or append canonical manuscript chapters directly in this module.

export const CHAPTERS = [
  {
    id: 'prologue',
    number: 'PROLOGUE',
    title: 'Bầu Trời Hai Mặt — The Sky With Two Faces',
    subtitle: 'Tác giả Dokutah W.S · Far-Future Earth Continuum',
    readingMinutes: 4,
    paragraphs: [
      'Nhiều thiên niên kỷ sau kỷ băng giá của Through Frost and Myth, Trái Đất không còn giữ được một bầu trời nguyên vẹn. Phía trên tầng mây xám đặc quánh nhiễu sóng analog là ranh giới quyền lực chia đôi nhân loại—một bầu trời mang hai gương mặt đối lập.',
      'Trên bản đồ địa chính trị của thế giới mới, địa cầu bị xẻ dọc thành ba khối đối trọng. N.A.T.I.O.N nắm trọn Châu Á, Châu Úc, nửa phía Đông Ấn Độ và phần nước Nga trải dài từ dãy Ural sang Viễn Đông. Đối diện bên kia chiến tuyến là ORGANIZATION với toàn bộ Châu Âu, phần Nga phía Tây Ural, Trung Đông, nửa phía Tây Ấn Độ và trọn vẹn Châu Phi.',
      'Bên kia hai đại dương mênh mông, UNITED giữ vững toàn bộ Châu Mỹ từ cực Bắc tới tận mũi Nam Mỹ—lặng lẽ quan sát màn nhiễu xám bao trùm Cựu Thế Giới.',
      'Dọc theo đường phân chia Ấn Độ và sườn núi Ural, ba tín hiệu vô tuyến lại cùng lúc thức giấc giữa nền tuyết trắng của màn hình CRT cổ. Cuộc chiến giành lấy gương mặt thật của bầu trời sắp bắt đầu.'
    ],
  },
  {
    id: 'ch-01',
    number: 'CHAPTER 01',
    title: 'Đường Cắt Ural & Nửa Ấn Độ',
    subtitle: 'Ural Partition Ridge // 78°E Indian Meridian',
    readingMinutes: 5,
    paragraphs: [
      'Màn hình cathode trong toa chỉ huy của N.A.T.I.O.N rung nhẹ trước khi hiện lên dải tọa độ xám lạnh dọc dãy Ural. Ở bên này sườn núi là những pháo đài thép nối dài tới tận biển Hoa Đông; chỉ cách vài kilômét về phía Tây đã thuộc phạm vi kiểm soát của cánh quân Organization.',
      'Cùng giờ đó tại Ấn Độ, đường biên giới chạy thẳng từ bắc xuống nam chia đôi tiểu lục địa. Phía Tây thuộc Organization với các tháp kiểm soát tầng cao nối liền Trung Đông và Châu Phi; phía Đông là mạng lưới thiết giáp đường sắt của N.A.T.I.O.N vươn xuống tới Châu Úc.',
      'Một đường ranh giới, hai bầu trời. Chỉ cần một bên phá vỡ im lặng vô tuyến, toàn bộ bán cầu Đông sẽ bùng cháy.'
    ],
  },
  {
    id: 'ch-02',
    number: 'CHAPTER 02',
    title: 'Ánh Nhìn Từ Tây Bán Cầu',
    subtitle: 'United Command Grid // Pan-American Horizon',
    readingMinutes: 5,
    paragraphs: [
      'Trong khi Cựu Thế Giới căng mình dọc chiến tuyến Ural–Ấn Độ, mọi tín hiệu từ Châu Mỹ đều đi qua mạng lưới quan trắc lưỡng đại dương của UNITED.',
      'Từ dãy Andes cho tới đồng bằng Bắc Mỹ, các trạm thu sóng dài ghi nhận rõ từng xung nhiễu phát ra từ chiếc kim chọc trời của Organization và những tổ hợp lò phản ứng dưới băng của N.A.T.I.O.N.',
      'Trái Đất có ba khối, nhưng bầu trời chỉ có hai mặt. Và cả ba lá cờ đều đang tiến dần về cùng một giao điểm.'
    ],
  },
];

export function getChapterById(id) {
  return CHAPTERS.find((c) => c.id === id) || CHAPTERS[0];
}
