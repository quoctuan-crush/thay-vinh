using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace ExamDesk
{
    // Names match the solver and persisted MongoDB snapshots. No transport-specific DTOs.
    internal sealed class Term
    {
        public string semesterId, name;
        public bool hasLegacy;
        public override string ToString()
        {
            return semesterId + "   ·   " + name;
        }
    }

    internal sealed class Slot
    {
        public string slotId, date, time;
        public int invigilators, maxRooms;
        public string DayLabel()
        {
            return DateTime.ParseExact(date, "yyyy-MM-dd", CultureInfo.InvariantCulture).ToString("dd/MM/yyyy", CultureInfo.InvariantCulture);
        }

        public string Label()
        {
            return DayLabel() + "  ·  " + time + "  ·  " + slotId;
        }
    }

    internal sealed class Room
    {
        public string roomId, building;
        public int capacity;
        public bool lab;
        public string[] availableSlotIds;
    }

    internal class Course
    {
        public string courseId, name, lecturer;
        public int enrolled;
        public int? durationMinutes;
        public bool requireLab;
        public string[] allowedSlotIds, conflictIds;
    }

    internal sealed class InputRow : Course
    {
        public string[] studentIds;
    }

    internal sealed class Registration
    {
        public string courseId, studentId;
    }

    internal sealed class Catalog
    {
        public string semesterId, name;
        public int catalogVersion = 1, invigilatorsPerRoom = 2;
        public Slot[] slots = new Slot[0];
        public Room[] rooms = new Room[0];
        public Course[] courses = new Course[0];
        public Registration[] enrollments = new Registration[0];
        public object Snapshot(Config config)
        {
            return new
            {
                semesterId,
                catalogVersion,
                invigilatorsPerRoom,
                slots,
                rooms,
                courses,
                enrollments,
                config.weights
            };
        }

        public static Catalog Fresh(string id, string title, bool sample)
        {
            var data = new Catalog
            {
                semesterId = id,
                name = title
            };
            var date = DateTime.Today.AddDays(7);
            data.slots = Enumerable.Range(0, sample ? 4 : 2).Select(i => new Slot { slotId = "C" + (i + 1), date = date.AddDays(i / 2).ToString("yyyy-MM-dd"), time = i % 2 == 0 ? "07:30" : "13:30", maxRooms = 3, invigilators = 6 }).ToArray();
            if (!sample)
                return data;
            var ids = data.slots.Select(s => s.slotId).ToArray();
            data.rooms = new[]
            {
                new Room
                {
                    roomId = "A101",
                    building = "A",
                    capacity = 40,
                    availableSlotIds = ids
                },
                new Room
                {
                    roomId = "A102",
                    building = "A",
                    capacity = 40,
                    availableSlotIds = ids
                },
                new Room
                {
                    roomId = "B201",
                    building = "B",
                    capacity = 35,
                    lab = true,
                    availableSlotIds = ids
                }
            };
            var codes = new[]
            {
                "MATH",
                "WEB",
                "DB",
                "ENG",
                "NET",
                "STAT"
            };
            var names = new[]
            {
                "Toán cao cấp",
                "Lập trình Web",
                "Cơ sở dữ liệu",
                "Tiếng Anh",
                "Mạng máy tính",
                "Xác suất thống kê"
            };
            var lecturers = new[]
            {
                "Trần Minh",
                "Lê Thu",
                "Vũ Hoàng",
                "Phan Thảo",
                "Lê Thu",
                "Trần Minh"
            };
            var sizes = new[]
            {
                46,
                25,
                38,
                35,
                22,
                36
            };
            var starts = new[]
            {
                1,
                34,
                60,
                80,
                15,
                105
            };
            data.courses = codes.Select((code, i) => new Course { courseId = code, name = names[i], lecturer = lecturers[i], enrolled = sizes[i], durationMinutes = i % 2 == 0 ? 90 : 60, allowedSlotIds = ids, requireLab = i == 1 || i == 4, conflictIds = new string[0] }).ToArray();
            data.enrollments = codes.SelectMany((code, i) => Enumerable.Range(starts[i], sizes[i]).Select(n => new Registration { courseId = code, studentId = "SV" + n.ToString("000") })).ToArray();
            return data;
        }
    }

    internal sealed class Config
    {
        public string semesterId;
        public int catalogVersion;
        public string[] roomIds, algorithms =
        {
            "DSATUR",
            "WP"
        };
        public int[] seeds =
        {
            17,
            31
        };
        public int limitMs = 20000, maxRlSteps = 40;
        public bool enableRl = false;
        public double[] weights =
        {
            3,
            1,
            5,
            2
        };
        public void Use(Catalog c)
        {
            semesterId = c.semesterId;
            catalogVersion = c.catalogVersion;
            roomIds = c.rooms.Select(r => r.roomId).ToArray();
        }
    }

    internal sealed class Allocation
    {
        public string roomId, building;
        public int allocated, capacity;
    }

    internal sealed class Exam
    {
        public string courseId, date, slotId;
        public int enrolled;
        public Allocation[] rooms;
    }

    internal sealed class Run
    {
        public string algorithm, status, reason, optimization, modelVersion;
        public int seed;
        public int? slotsUsed;
        public double? baselinePenalty, finalPenalty, elapsedMs;
        public Exam[] schedule;
        public bool Valid()
        {
            return status == "SUCCEEDED" && schedule != null && schedule.Length > 0;
        }

        public override string ToString()
        {
            return algorithm + "   ·   Seed " + seed + (Valid() ? "   ·   " + schedule.Select(e => e.slotId).Distinct().Count() + " ca   ·   " + finalPenalty.GetValueOrDefault().ToString("0.##") + " điểm phạt" : "   ·   " + Status.Text(status));
        }
    }

    internal sealed class HistoryItem
    {
        public string id, semesterId, createdAt, status;
        public int runsTotal, succeeded;
    }

    internal sealed class Reply
    {
        public string type, message, source, field, status;
        public int line, finished, total, mongoPid;
        public Catalog catalog;
        public Config config;
        public Run[] runs;
        public InputRow[] rows;
        public Term[] semesters;
        public HistoryItem[] items;
    }

    internal static class Status
    {
        public static string Text(string value)
        {
            switch (value)
            {
                case "SUCCEEDED":
                    return "Thành công";
                case "COMPLETED":
                    return "Hoàn tất";
                case "CANCELLED":
                    return "Đã hủy";
                case "SKIPPED":
                    return "Đã bỏ qua";
                case "TIMEOUT":
                    return "Hết thời gian";
                case "INTERRUPTED":
                    return "Gián đoạn";
                case "PENDING":
                    return "Đang chờ";
                case "RUNNING":
                    return "Đang chạy";
                default:
                    return "Không có lịch";
            }
        }
    }
}
